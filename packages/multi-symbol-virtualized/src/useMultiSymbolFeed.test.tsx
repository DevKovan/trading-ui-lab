// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react";
import type { WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { beforeEach, describe, expect, it } from "vitest";
import { useMultiSymbolStore } from "./store";
import { useMultiSymbolFeed } from "./useMultiSymbolFeed";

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

describe("useMultiSymbolFeed", () => {
  beforeEach(() => {
    useMultiSymbolStore.setState({ connectionState: "disconnected", symbolIds: [], symbols: {} });
  });

  it("buffers WS-driven ticker batches and only commits to the store when a frame runs", async () => {
    const scheduler = createManualScheduler();
    const sockets: FakeSocket[] = [];

    renderHook(() =>
      useMultiSymbolFeed(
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
    // The manager has already transitioned to "live" internally, but
    // nothing reaches the store until a frame actually runs.
    expect(useMultiSymbolStore.getState().connectionState).toBe("disconnected");

    sockets[0]!.onmessage?.({
      data: JSON.stringify([{ symbol: "BTCUSDT", price: 64512.34, changePercent: 1.25 }]),
    });

    await waitFor(() => {
      scheduler.runFrames();
      expect(useMultiSymbolStore.getState().connectionState).toBe("live");
    });

    expect(useMultiSymbolStore.getState().symbols.BTCUSDT).toEqual({ price: 64512.34, changePercent: 1.25 });
    expect(useMultiSymbolStore.getState().symbolIds).toEqual(["BTCUSDT"]);
  });
});
