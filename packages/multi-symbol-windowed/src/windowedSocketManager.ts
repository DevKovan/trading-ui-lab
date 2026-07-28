import type { TickerUpdate } from "@trading-ui-lab/shared-ui";
import type { ConnectionState, WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { defaultCreateSocket } from "./websocket";
import { buildSubscribeMessage, buildUnsubscribeMessage, parseWindowedTickerMessage } from "./windowedTickerFeed";

export interface BackoffOptions {
  baseDelayMs?: number;
  maxDelayMs?: number;
  factor?: number;
  random?: () => number;
}

const BACKOFF_DEFAULTS: Required<BackoffOptions> = {
  baseDelayMs: 250,
  maxDelayMs: 30_000,
  factor: 2,
  random: Math.random,
};

/**
 * Duplicated from ws-resilient-socket's internal (unexported) backoff
 * module rather than imported: that package's public surface is
 * `createStreamManager`/`createSocketManager`, neither of which exposes a
 * `send` a dynamic SUBSCRIBE/UNSUBSCRIBE protocol needs, and this variant
 * is scoped to not modify that package's core. The formula itself (full
 * jitter, same rationale: avoid every client reconnecting in lockstep) is
 * identical.
 */
function computeBackoffDelay(attempt: number, options: BackoffOptions = {}): number {
  const { baseDelayMs, maxDelayMs, factor, random } = { ...BACKOFF_DEFAULTS, ...options };
  const cappedExponential = Math.min(maxDelayMs, baseDelayMs * factor ** attempt);
  return Math.floor(random() * cappedExponential);
}

export type WindowedSocketEvent =
  | { type: "connectionState"; state: ConnectionState }
  | { type: "ticker"; update: TickerUpdate }
  /** Fires after every successful open, including the first. A fresh socket has no memory of prior SUBSCRIBE calls, so this is the signal to resync. */
  | { type: "opened" };

export interface WindowedSocketManagerConfig {
  wsUrl: string;
  createSocket?: (url: string) => WebSocketLike;
  backoffOptions?: BackoffOptions;
}

export interface WindowedSocketManager {
  connect: () => void;
  disconnect: () => void;
  /** Sends one batched SUBSCRIBE covering every given symbol. */
  sendSubscribe: (symbols: string[]) => void;
  /** Sends one batched UNSUBSCRIBE covering every given symbol. */
  sendUnsubscribe: (symbols: string[]) => void;
  subscribe: (listener: (event: WindowedSocketEvent) => void) => () => void;
}

/**
 * A single persistent connection to Binance's `/ws` base endpoint (not a
 * per-symbol stream path) that SUBSCRIBE/UNSUBSCRIBE messages target
 * dynamically after connecting — the piece that makes "only the visible
 * symbols have a live channel" possible. Contrast with
 * `createStreamManager` (used by both other multi-symbol variants and the
 * trade tape): that manager's `wsUrl` bakes the stream(s) into the URL
 * itself and never sends anything after opening, which is the right shape
 * for a fixed, unchanging subscription but can't express "subscribe to
 * this symbol now, unsubscribe from that one" over the connection's
 * lifetime.
 */
export function createWindowedSocketManager(config: WindowedSocketManagerConfig): WindowedSocketManager {
  const createSocket = config.createSocket ?? defaultCreateSocket;

  let connectionState: ConnectionState = "disconnected";
  let socket: WebSocketLike | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let reconnectAttempt = 0;
  let nextRequestId = 1;

  const listeners = new Set<(event: WindowedSocketEvent) => void>();

  function emit(event: WindowedSocketEvent): void {
    for (const listener of listeners) {
      listener(event);
    }
  }

  function teardownSocket(): void {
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
    emit({ type: "connectionState", state: connectionState });
    const delay = computeBackoffDelay(reconnectAttempt, config.backoffOptions);
    reconnectAttempt += 1;
    reconnectTimer = setTimeout(() => {
      connectionState = "connecting";
      emit({ type: "connectionState", state: connectionState });
      openSocket();
    }, delay);
  }

  function openSocket(): void {
    socket = createSocket(config.wsUrl);
    socket.onopen = () => {
      connectionState = "live";
      reconnectAttempt = 0;
      emit({ type: "connectionState", state: connectionState });
      emit({ type: "opened" });
    };
    socket.onmessage = (event) => {
      const update = parseWindowedTickerMessage(event.data);
      if (update !== null) {
        emit({ type: "ticker", update });
      }
    };
    socket.onclose = () => {
      scheduleReconnect();
    };
    socket.onerror = () => {
      scheduleReconnect();
    };
  }

  function send(message: unknown): void {
    socket?.send(JSON.stringify(message));
  }

  return {
    connect() {
      if (connectionState !== "disconnected") {
        return;
      }
      connectionState = "connecting";
      emit({ type: "connectionState", state: connectionState });
      openSocket();
    },
    disconnect() {
      clearTimeout(reconnectTimer);
      teardownSocket();
      connectionState = "disconnected";
      reconnectAttempt = 0;
      emit({ type: "connectionState", state: connectionState });
    },
    sendSubscribe(symbols) {
      if (symbols.length === 0) {
        return;
      }
      send(buildSubscribeMessage(symbols, nextRequestId++));
    },
    sendUnsubscribe(symbols) {
      if (symbols.length === 0) {
        return;
      }
      send(buildUnsubscribeMessage(symbols, nextRequestId++));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
