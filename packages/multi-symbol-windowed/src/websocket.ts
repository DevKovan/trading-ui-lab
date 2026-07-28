import type { WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";

/**
 * Same minimal `WebSocketLike` construction ws-resilient-socket's own
 * `defaultCreateSocket` does, duplicated rather than imported: that
 * function isn't part of the package's public surface (only the
 * `WebSocketLike` type is), and this variant is scoped to not modify that
 * package's core.
 */
export function defaultCreateSocket(url: string): WebSocketLike {
  return new WebSocket(url) as unknown as WebSocketLike;
}
