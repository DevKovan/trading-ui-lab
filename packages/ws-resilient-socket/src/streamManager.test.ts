import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStreamManager } from "./streamManager";
import type { WebSocketLike } from "./websocket";

interface FakeItem {
  id: number;
}

class FakeSocket implements WebSocketLike {
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  closed = false;

  send(): void {}

  close(): void {
    this.closed = true;
  }

  emitOpen(): void {
    this.onopen?.();
  }

  emitMessage(item: FakeItem): void {
    this.onmessage?.({ data: JSON.stringify(item) });
  }

  emitClose(): void {
    this.onclose?.();
  }

  emitError(): void {
    this.onerror?.();
  }
}

describe("createStreamManager", () => {
  let sockets: FakeSocket[];

  beforeEach(() => {
    vi.useFakeTimers();
    sockets = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function createSocket(): FakeSocket {
    const socket = new FakeSocket();
    sockets.push(socket);
    return socket;
  }

  it("connects and goes live as soon as the socket opens — no snapshot phase", () => {
    const manager = createStreamManager<FakeItem>({
      wsUrl: "ws://test",
      parseMessage: (raw) => JSON.parse(raw) as FakeItem,
      createSocket,
    });

    manager.connect();
    expect(manager.getSnapshot().connectionState).toBe("connecting");

    sockets[0]!.emitOpen();
    expect(manager.getSnapshot().connectionState).toBe("live");
  });

  it("buffers items newest-first and trims at maxItems", () => {
    const manager = createStreamManager<FakeItem>({
      wsUrl: "ws://test",
      parseMessage: (raw) => JSON.parse(raw) as FakeItem,
      createSocket,
      maxItems: 3,
    });

    manager.connect();
    sockets[0]!.emitOpen();

    sockets[0]!.emitMessage({ id: 1 });
    sockets[0]!.emitMessage({ id: 2 });
    sockets[0]!.emitMessage({ id: 3 });
    sockets[0]!.emitMessage({ id: 4 });

    expect(manager.getSnapshot().items).toEqual([{ id: 4 }, { id: 3 }, { id: 2 }]);
  });

  it("escalates live -> stale -> reconnecting on prolonged heartbeat silence", async () => {
    const manager = createStreamManager<FakeItem>({
      wsUrl: "ws://test",
      parseMessage: (raw) => JSON.parse(raw) as FakeItem,
      createSocket,
      heartbeatTimeoutMs: 1000,
      backoffOptions: { random: () => 0 },
    });

    manager.connect();
    sockets[0]!.emitOpen();
    expect(manager.getSnapshot().connectionState).toBe("live");

    await vi.advanceTimersByTimeAsync(1000);
    expect(manager.getSnapshot().connectionState).toBe("stale");

    // Second timeout with no recovering message in between escalates to a
    // reconnect; with a 0ms backoff the reconnect timer is due the same
    // instant the heartbeat timer fires, so it needs one more tick of the
    // fake clock past that instant to actually flush, landing back on
    // "connecting" with a brand-new socket.
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(1);
    expect(manager.getSnapshot().connectionState).toBe("connecting");
    expect(sockets.length).toBe(2);
    expect(sockets[0]!.closed).toBe(true);
  });

  it("a message after a stale timeout recovers straight back to live", () => {
    const manager = createStreamManager<FakeItem>({
      wsUrl: "ws://test",
      parseMessage: (raw) => JSON.parse(raw) as FakeItem,
      createSocket,
      heartbeatTimeoutMs: 1000,
    });

    manager.connect();
    sockets[0]!.emitOpen();

    vi.advanceTimersByTime(1000);
    expect(manager.getSnapshot().connectionState).toBe("stale");

    sockets[0]!.emitMessage({ id: 1 });
    expect(manager.getSnapshot().connectionState).toBe("live");
  });

  it("socket error/close reconnects with a fresh socket after a backoff delay", async () => {
    const manager = createStreamManager<FakeItem>({
      wsUrl: "ws://test",
      parseMessage: (raw) => JSON.parse(raw) as FakeItem,
      createSocket,
      backoffOptions: { random: () => 0.5, baseDelayMs: 200, factor: 1 },
    });

    manager.connect();
    sockets[0]!.emitOpen();

    sockets[0]!.emitClose();
    expect(manager.getSnapshot().connectionState).toBe("reconnecting");
    expect(sockets[0]!.closed).toBe(true);
    expect(sockets.length).toBe(1);

    await vi.advanceTimersByTimeAsync(50);
    expect(sockets.length).toBe(1);

    await vi.advanceTimersByTimeAsync(60);
    expect(sockets.length).toBe(2);
    expect(manager.getSnapshot().connectionState).toBe("connecting");
  });

  it("onerror reconnects the same way as onclose", async () => {
    const manager = createStreamManager<FakeItem>({
      wsUrl: "ws://test",
      parseMessage: (raw) => JSON.parse(raw) as FakeItem,
      createSocket,
      backoffOptions: { random: () => 0 },
    });

    manager.connect();
    sockets[0]!.emitOpen();
    sockets[0]!.emitError();

    expect(manager.getSnapshot().connectionState).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(1);
    expect(sockets.length).toBe(2);
  });

  it("disconnect() tears down the socket, clears items, and resets state", () => {
    const manager = createStreamManager<FakeItem>({
      wsUrl: "ws://test",
      parseMessage: (raw) => JSON.parse(raw) as FakeItem,
      createSocket,
    });

    manager.connect();
    sockets[0]!.emitOpen();
    sockets[0]!.emitMessage({ id: 1 });

    manager.disconnect();
    expect(sockets[0]!.closed).toBe(true);
    expect(manager.getSnapshot()).toEqual({ connectionState: "disconnected", items: [] });
  });
});
