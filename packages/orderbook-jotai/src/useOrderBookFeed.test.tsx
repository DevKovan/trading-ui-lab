// @vitest-environment jsdom
import type { DepthSnapshot, WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { renderHook, waitFor } from "@testing-library/react";
import { getDefaultStore } from "jotai";
import { beforeEach, describe, expect, it } from "vitest";
import { bookOrderAtom, connectionStateAtom, resetBookAtom } from "./store";
import { useOrderBookFeed } from "./useOrderBookFeed";

const store = getDefaultStore();

function createManualScheduler() {
  const handles = new Map<number, FrameRequestCallback>();
  let nextHandle = 1;
  return {
    requestFrame: (callback: FrameRequestCallback) => {
      const handle = nextHandle++;
      handles.set(handle, callback);
      return handle;
    },
    cancelFrame: (handle: number) => {
      handles.delete(handle);
    },
    runFrames: (time = 0) => {
      const callbacks = [...handles.values()];
      handles.clear();
      for (const callback of callbacks) {
        callback(time);
      }
    },
  };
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
}

function makeSnapshot(): DepthSnapshot {
  return {
    lastUpdateId: 1,
    bids: [{ price: 100, size: 1 }],
    asks: [{ price: 101, size: 1 }],
  };
}

describe("useOrderBookFeed", () => {
  beforeEach(() => {
    store.set(resetBookAtom);
  });

  it("buffers WS-driven updates and only commits to the atoms when a frame runs", async () => {
    const scheduler = createManualScheduler();
    const sockets: FakeSocket[] = [];

    renderHook(() =>
      useOrderBookFeed(
        {
          wsUrl: "ws://test",
          fetchSnapshot: () => Promise.resolve(makeSnapshot()),
          parseMessage: (raw) => JSON.parse(raw),
          createSocket: () => {
            const socket = new FakeSocket();
            sockets.push(socket);
            return socket;
          },
        },
        scheduler,
      ),
    );

    sockets[0]!.onopen?.();

    // The manager has already transitioned past "disconnected" internally
    // (it notified its own subscribers), but nothing reaches the atoms
    // until a frame actually runs — that's the decoupling under test.
    expect(store.get(connectionStateAtom)).toBe("disconnected");

    await waitFor(() => {
      scheduler.runFrames();
      expect(store.get(connectionStateAtom)).toBe("live");
    });

    expect(store.get(bookOrderAtom)).toEqual({ bids: [100], asks: [101] });
  });
});
