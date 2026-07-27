/**
 * Minimal surface of the browser WebSocket this package depends on —
 * injectable so tests can drive a manager with a fake socket instead of a
 * real network connection. Shared by every resilient stream manager in
 * this package (order book, trade tape, ...), not specific to any one of
 * them.
 */
export interface WebSocketLike {
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
}

export function defaultCreateSocket(url: string): WebSocketLike {
  return new WebSocket(url) as unknown as WebSocketLike;
}
