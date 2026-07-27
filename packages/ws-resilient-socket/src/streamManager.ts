import { computeBackoffDelay, type BackoffOptions } from "./backoff";
import { createHeartbeatMonitor, type HeartbeatMonitor } from "./heartbeat";
import type { ConnectionState } from "./types";
import { defaultCreateSocket, type WebSocketLike } from "./websocket";

export interface StreamManagerConfig<T> {
  wsUrl: string;
  parseMessage: (raw: string) => T;
  heartbeatTimeoutMs?: number;
  backoffOptions?: BackoffOptions;
  createSocket?: (url: string) => WebSocketLike;
  /** Bound on the buffered items array. Defaults to 100. */
  maxItems?: number;
}

export interface StreamSnapshot<T> {
  connectionState: ConnectionState;
  /** Newest-first — the most recently received item is always items[0]. */
  items: T[];
}

export interface StreamManager<T> {
  connect: () => void;
  disconnect: () => void;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => StreamSnapshot<T>;
}

/**
 * A resilient WS stream manager for unbounded, append-only message streams
 * (trade tape, and anything else shaped like "parse each message, keep the
 * last N") — the simpler sibling of createSocketManager's book logic. There
 * is no REST snapshot or resync step here: unlike an order book, there's
 * nothing to reconcile a fresh connection against, so the state machine
 * skips straight from `connecting` to `live` on socket open instead of
 * passing through a `syncing` phase.
 */
export function createStreamManager<T>(config: StreamManagerConfig<T>): StreamManager<T> {
  const createSocket = config.createSocket ?? defaultCreateSocket;
  const heartbeatTimeoutMs = config.heartbeatTimeoutMs ?? 10_000;
  const maxItems = config.maxItems ?? 100;

  let connectionState: ConnectionState = "disconnected";
  let socket: WebSocketLike | null = null;
  let heartbeat: HeartbeatMonitor | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let reconnectAttempt = 0;
  let items: T[] = [];

  const listeners = new Set<() => void>();
  let cachedSnapshot: StreamSnapshot<T> = { connectionState, items };

  function notify(): void {
    cachedSnapshot = { connectionState, items };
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
    connectionState = "reconnecting";
    const delay = computeBackoffDelay(reconnectAttempt, config.backoffOptions);
    reconnectAttempt += 1;
    reconnectTimer = setTimeout(() => {
      connectionState = "connecting";
      openSocket();
      notify();
    }, delay);
    notify();
  }

  function openSocket(): void {
    socket = createSocket(config.wsUrl);
    socket.onopen = () => {
      connectionState = "live";
      reconnectAttempt = 0;
      // Created on open, not on any snapshot event — there's no snapshot
      // phase to wait out here, unlike createSocketManager.
      heartbeat = createHeartbeatMonitor({
        timeoutMs: heartbeatTimeoutMs,
        onTimeout: () => {
          if (connectionState === "live") {
            connectionState = "stale";
            notify();
          } else if (connectionState === "stale") {
            // Second consecutive silence with no recovery in between —
            // escalate from "probably just quiet" to "actually reconnect".
            scheduleReconnect();
          }
        },
      });
      notify();
    };
    socket.onmessage = (event) => {
      const item = config.parseMessage(event.data);
      // Prepend + trim: PLAN.md's "fixed-length array" bound, kept
      // newest-first so consumers can render it directly without a reverse.
      items = [item, ...items].slice(0, maxItems);
      heartbeat?.markAlive();
      if (connectionState === "stale") {
        connectionState = "live";
      }
      notify();
    };
    socket.onclose = () => {
      scheduleReconnect();
    };
    socket.onerror = () => {
      scheduleReconnect();
    };
  }

  return {
    connect() {
      if (connectionState !== "disconnected") {
        return;
      }
      connectionState = "connecting";
      notify();
      openSocket();
    },
    disconnect() {
      clearTimeout(reconnectTimer);
      teardownSocket();
      connectionState = "disconnected";
      items = [];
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
