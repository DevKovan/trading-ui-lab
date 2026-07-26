import type { ConnectionState } from "./types";

export type ConnectionEvent =
  | { type: "CONNECT" }
  | { type: "SOCKET_OPEN" }
  | { type: "SNAPSHOT_LOADED" }
  | { type: "HEARTBEAT_TIMEOUT" }
  | { type: "HEARTBEAT_OK" }
  | { type: "SEQUENCE_GAP" }
  | { type: "SOCKET_CLOSED" }
  | { type: "SOCKET_ERROR" }
  | { type: "DISCONNECT" };

const transitions: Record<ConnectionState, Partial<Record<ConnectionEvent["type"], ConnectionState>>> = {
  disconnected: {
    CONNECT: "connecting",
  },
  connecting: {
    SOCKET_OPEN: "syncing",
    SOCKET_ERROR: "reconnecting",
    SOCKET_CLOSED: "reconnecting",
    DISCONNECT: "disconnected",
  },
  syncing: {
    SNAPSHOT_LOADED: "live",
    SOCKET_ERROR: "reconnecting",
    SOCKET_CLOSED: "reconnecting",
    DISCONNECT: "disconnected",
  },
  live: {
    HEARTBEAT_TIMEOUT: "stale",
    SEQUENCE_GAP: "reconnecting",
    SOCKET_ERROR: "reconnecting",
    SOCKET_CLOSED: "reconnecting",
    DISCONNECT: "disconnected",
  },
  stale: {
    HEARTBEAT_OK: "live",
    HEARTBEAT_TIMEOUT: "reconnecting",
    SEQUENCE_GAP: "reconnecting",
    SOCKET_ERROR: "reconnecting",
    SOCKET_CLOSED: "reconnecting",
    DISCONNECT: "disconnected",
  },
  reconnecting: {
    CONNECT: "connecting",
    DISCONNECT: "disconnected",
  },
};

/**
 * Pure reducer for the socket connection lifecycle. No I/O, no timers —
 * callers (the socket manager) decide when to dispatch each event.
 */
export function connectionReducer(state: ConnectionState, event: ConnectionEvent): ConnectionState {
  return transitions[state][event.type] ?? state;
}

export const initialConnectionState: ConnectionState = "disconnected";
