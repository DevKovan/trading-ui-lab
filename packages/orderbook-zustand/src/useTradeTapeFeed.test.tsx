// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react";
import type { WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { beforeEach, describe, expect, it } from "vitest";
import { useTradeTapeStore } from "./tradeTapeStore";
import { useTradeTapeFeed } from "./useTradeTapeFeed";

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

describe("useTradeTapeFeed", () => {
  beforeEach(() => {
    useTradeTapeStore.setState({ connectionState: "disconnected", trades: [] });
  });

  it("buffers WS-driven trades and only commits to the store when a frame runs", async () => {
    const scheduler = createManualScheduler();
    const sockets: FakeSocket[] = [];

    renderHook(() =>
      useTradeTapeFeed(
        {
          wsUrl: "ws://test",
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
    sockets[0]!.onmessage?.({ data: JSON.stringify({ id: 1, price: 100, size: 1, side: "buy", timestamp: 0 }) });

    // Nothing reaches the store until a frame actually runs — the manager
    // has already buffered the trade internally.
    expect(useTradeTapeStore.getState().trades).toEqual([]);

    await waitFor(() => {
      scheduler.runFrames();
      expect(useTradeTapeStore.getState().connectionState).toBe("live");
    });

    expect(useTradeTapeStore.getState().trades).toEqual([{ id: 1, price: 100, size: 1, side: "buy", timestamp: 0 }]);
  });
});
