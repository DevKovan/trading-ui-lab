import { computeBackoffDelay, type BackoffOptions } from "./backoff";
import { applyDiffToBook, bookFromSnapshot, bookToLevels, type OrderBook } from "./book";
import { createHeartbeatMonitor, type HeartbeatMonitor } from "./heartbeat";
import { reconcileBufferedDiffs } from "./resync";
import { checkDiffContinuity } from "./sequenceGap";
import { connectionReducer, initialConnectionState, type ConnectionEvent } from "./stateMachine";
import type { ConnectionState, DepthDiff, DepthSnapshot, PriceLevel } from "./types";

/**
 * Minimal surface of the browser WebSocket this module depends on —
 * injectable so tests can drive the manager with a fake socket instead of
 * a real network connection.
 */
export interface WebSocketLike {
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
}

export interface SocketManagerConfig {
  wsUrl: string;
  fetchSnapshot: () => Promise<DepthSnapshot>;
  parseMessage: (raw: string) => DepthDiff;
  heartbeatTimeoutMs?: number;
  backoffOptions?: BackoffOptions;
  createSocket?: (url: string) => WebSocketLike;
}

export interface BookSnapshot {
  connectionState: ConnectionState;
  bids: PriceLevel[];
  asks: PriceLevel[];
}

export interface SocketManager {
  connect: () => void;
  disconnect: () => void;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => BookSnapshot;
}

const EMPTY_LEVELS: PriceLevel[] = [];

function defaultCreateSocket(url: string): WebSocketLike {
  return new WebSocket(url) as unknown as WebSocketLike;
}

export function createSocketManager(config: SocketManagerConfig): SocketManager {
  const createSocket = config.createSocket ?? defaultCreateSocket;
  const heartbeatTimeoutMs = config.heartbeatTimeoutMs ?? 10_000;

  let connectionState: ConnectionState = initialConnectionState;
  let socket: WebSocketLike | null = null;
  let heartbeat: HeartbeatMonitor | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let reconnectAttempt = 0;

  let book: OrderBook | null = null;
  let diffBuffer: DepthDiff[] = [];
  let lastAppliedFinalUpdateId = -1;
  let syncToken = 0;

  const listeners = new Set<() => void>();
  let cachedSnapshot: BookSnapshot = { connectionState, bids: EMPTY_LEVELS, asks: EMPTY_LEVELS };

  function dispatch(event: ConnectionEvent): void {
    connectionState = connectionReducer(connectionState, event);
  }

  function notify(): void {
    const levels = book ? bookToLevels(book) : { bids: EMPTY_LEVELS, asks: EMPTY_LEVELS };
    cachedSnapshot = { connectionState, ...levels };
    for (const listener of listeners) {
      listener();
    }
  }

  function teardownSocket(): void {
    heartbeat?.stop();
    heartbeat = null;
    if (socket) {
      socket.onopen = null;
      socket.onclose = null;
      socket.onerror = null;
      socket.onmessage = null;
      socket.close();
      socket = null;
    }
  }

  function scheduleReconnect(): void {
    teardownSocket();
    const delay = computeBackoffDelay(reconnectAttempt, config.backoffOptions);
    reconnectAttempt += 1;
    reconnectTimer = setTimeout(() => {
      dispatch({ type: "CONNECT" });
      openSocket();
      notify();
    }, delay);
    notify();
  }

  function handleLiveDiff(diff: DepthDiff): void {
    const continuity = checkDiffContinuity(lastAppliedFinalUpdateId, diff);
    if (continuity === "stale") {
      return;
    }
    if (continuity === "gap" || !book) {
      dispatch({ type: "SEQUENCE_GAP" });
      scheduleReconnect();
      return;
    }
    applyDiffToBook(book, diff);
    lastAppliedFinalUpdateId = diff.finalUpdateId;
    heartbeat?.markAlive();
    if (connectionState === "stale") {
      dispatch({ type: "HEARTBEAT_OK" });
    }
    notify();
  }

  async function syncFromSnapshot(): Promise<void> {
    const token = ++syncToken;
    diffBuffer = [];
    try {
      const snapshot = await config.fetchSnapshot();
      if (token !== syncToken) {
        return; // superseded by a later reconnect/resync
      }
      const result = reconcileBufferedDiffs(snapshot, diffBuffer);
      if (result.status === "gap") {
        dispatch({ type: "SEQUENCE_GAP" });
        scheduleReconnect();
        return;
      }
      book = bookFromSnapshot(snapshot);
      for (const diff of result.diffsToApply) {
        applyDiffToBook(book, diff);
      }
      lastAppliedFinalUpdateId =
        result.diffsToApply.at(-1)?.finalUpdateId ?? snapshot.lastUpdateId;
      diffBuffer = [];
      reconnectAttempt = 0;
      dispatch({ type: "SNAPSHOT_LOADED" });
      heartbeat = createHeartbeatMonitor({
        timeoutMs: heartbeatTimeoutMs,
        onTimeout: () => {
          dispatch({ type: "HEARTBEAT_TIMEOUT" });
          if (connectionState === "reconnecting") {
            scheduleReconnect();
          } else {
            notify();
          }
        },
      });
      notify();
    } catch {
      if (token !== syncToken) {
        return;
      }
      dispatch({ type: "SOCKET_ERROR" });
      scheduleReconnect();
    }
  }

  function openSocket(): void {
    socket = createSocket(config.wsUrl);
    socket.onopen = () => {
      dispatch({ type: "SOCKET_OPEN" });
      notify();
      void syncFromSnapshot();
    };
    socket.onmessage = (event) => {
      const diff = config.parseMessage(event.data);
      if (connectionState === "syncing") {
        diffBuffer.push(diff);
      } else if (connectionState === "live" || connectionState === "stale") {
        handleLiveDiff(diff);
      }
    };
    socket.onclose = () => {
      dispatch({ type: "SOCKET_CLOSED" });
      scheduleReconnect();
    };
    socket.onerror = () => {
      dispatch({ type: "SOCKET_ERROR" });
      scheduleReconnect();
    };
  }

  return {
    connect() {
      if (connectionState !== "disconnected") {
        return;
      }
      dispatch({ type: "CONNECT" });
      notify();
      openSocket();
    },
    disconnect() {
      clearTimeout(reconnectTimer);
      syncToken += 1;
      teardownSocket();
      dispatch({ type: "DISCONNECT" });
      book = null;
      diffBuffer = [];
      lastAppliedFinalUpdateId = -1;
      reconnectAttempt = 0;
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      return cachedSnapshot;
    },
  };
}
