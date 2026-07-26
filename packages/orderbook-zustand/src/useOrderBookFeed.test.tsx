// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react";
import type { DepthSnapshot, WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { beforeEach, describe, expect, it } from "vitest";
import { useOrderBookStore } from "./store";
import { useOrderBookFeed } from "./useOrderBookFeed";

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
    useOrderBookStore.setState({ connectionState: "disconnected", bids: [], asks: [] });
  });

  it("buffers WS-driven updates and only commits to the store when a frame runs", async () => {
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
    // (it notified its own subscribers), but nothing reaches the store
    // until a frame actually runs — that's the decoupling under test.
    expect(useOrderBookStore.getState().connectionState).toBe("disconnected");

    await waitFor(() => {
      scheduler.runFrames();
      expect(useOrderBookStore.getState().connectionState).toBe("live");
    });

    expect(useOrderBookStore.getState().bids).toEqual(makeSnapshot().bids);
  });
});
