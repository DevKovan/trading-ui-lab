import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSocketManager, type WebSocketLike } from "./socketManager";
import type { DepthDiff, DepthSnapshot } from "./types";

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

  emitMessage(diff: DepthDiff): void {
    this.onmessage?.({ data: JSON.stringify(diff) });
  }
}

function makeSnapshot(lastUpdateId: number): DepthSnapshot {
  return {
    lastUpdateId,
    bids: [{ price: 100, size: 1 }],
    asks: [{ price: 101, size: 1 }],
  };
}

describe("createSocketManager", () => {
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

  it("goes live once the socket opens and the snapshot resolves", async () => {
    const manager = createSocketManager({
      wsUrl: "ws://test",
      fetchSnapshot: () => Promise.resolve(makeSnapshot(10)),
      parseMessage: (raw) => JSON.parse(raw) as DepthDiff,
      createSocket,
    });

    manager.connect();
    expect(manager.getSnapshot().connectionState).toBe("connecting");

    sockets[0]!.emitOpen();
    expect(manager.getSnapshot().connectionState).toBe("syncing");

    await vi.waitFor(() => expect(manager.getSnapshot().connectionState).toBe("live"));
    expect(manager.getSnapshot().bids).toEqual([{ price: 100, size: 1 }]);
  });

  it("applies live diffs on top of the synced book", async () => {
    const manager = createSocketManager({
      wsUrl: "ws://test",
      fetchSnapshot: () => Promise.resolve(makeSnapshot(10)),
      parseMessage: (raw) => JSON.parse(raw) as DepthDiff,
      createSocket,
    });

    manager.connect();
    sockets[0]!.emitOpen();
    await vi.waitFor(() => expect(manager.getSnapshot().connectionState).toBe("live"));

    sockets[0]!.emitMessage({ firstUpdateId: 11, finalUpdateId: 11, bids: [{ price: 100, size: 5 }], asks: [] });
    expect(manager.getSnapshot().bids).toEqual([{ price: 100, size: 5 }]);
  });

  it("reconnects with a fresh socket when a sequence gap is detected", async () => {
    const manager = createSocketManager({
      wsUrl: "ws://test",
      fetchSnapshot: () => Promise.resolve(makeSnapshot(10)),
      parseMessage: (raw) => JSON.parse(raw) as DepthDiff,
      createSocket,
      backoffOptions: { random: () => 0 },
    });

    manager.connect();
    sockets[0]!.emitOpen();
    await vi.waitFor(() => expect(manager.getSnapshot().connectionState).toBe("live"));

    // finalUpdateId jumps from 10 straight to 20 — update ids 11-19 were missed.
    sockets[0]!.emitMessage({ firstUpdateId: 20, finalUpdateId: 20, bids: [], asks: [] });

    expect(manager.getSnapshot().connectionState).toBe("reconnecting");
    expect(sockets[0]!.closed).toBe(true);

    await vi.advanceTimersByTimeAsync(1);
    expect(sockets.length).toBe(2);
  });

  it("escalates live -> stale -> reconnecting on prolonged heartbeat silence", async () => {
    const manager = createSocketManager({
      wsUrl: "ws://test",
      fetchSnapshot: () => Promise.resolve(makeSnapshot(10)),
      parseMessage: (raw) => JSON.parse(raw) as DepthDiff,
      createSocket,
      heartbeatTimeoutMs: 1000,
      backoffOptions: { random: () => 0 },
    });

    manager.connect();
    sockets[0]!.emitOpen();
    await vi.waitFor(() => expect(manager.getSnapshot().connectionState).toBe("live"));

    await vi.advanceTimersByTimeAsync(1000);
    expect(manager.getSnapshot().connectionState).toBe("stale");

    // Second timeout escalates stale -> reconnecting; with a 0ms backoff the
    // reconnect fires within the same tick, landing back on "connecting".
    await vi.advanceTimersByTimeAsync(1000);
    expect(manager.getSnapshot().connectionState).toBe("connecting");
    expect(sockets.length).toBe(2);
    expect(sockets[0]!.closed).toBe(true);
  });

  it("disconnect() tears down the socket and resets state", async () => {
    const manager = createSocketManager({
      wsUrl: "ws://test",
      fetchSnapshot: () => Promise.resolve(makeSnapshot(10)),
      parseMessage: (raw) => JSON.parse(raw) as DepthDiff,
      createSocket,
    });

    manager.connect();
    sockets[0]!.emitOpen();
    await vi.waitFor(() => expect(manager.getSnapshot().connectionState).toBe("live"));

    manager.disconnect();
    expect(sockets[0]!.closed).toBe(true);
    expect(manager.getSnapshot()).toEqual({ connectionState: "disconnected", bids: [], asks: [] });
  });
});
