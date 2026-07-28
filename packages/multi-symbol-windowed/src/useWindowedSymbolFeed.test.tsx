// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import type { WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWindowedSymbolStore } from "./store";
import { useWindowedSymbolFeed } from "./useWindowedSymbolFeed";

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
  sent: string[] = [];
  closed = false;

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.closed = true;
  }
}

describe("useWindowedSymbolFeed", () => {
  beforeEach(() => {
    useWindowedSymbolStore.setState({ connectionState: "disconnected", symbolIds: [], symbols: {} });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => [
          { symbol: "BTCUSDT", lastPrice: "100", priceChangePercent: "1" },
          { symbol: "ETHUSDT", lastPrice: "50", priceChangePercent: "-1" },
        ],
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads the REST symbol universe on mount", async () => {
    const scheduler = createManualScheduler();
    renderHook(() =>
      useWindowedSymbolFeed(
        { createSocket: () => new FakeSocket(), debounceMs: 10 },
        scheduler,
      ),
    );

    await waitFor(() => {
      expect(useWindowedSymbolStore.getState().symbolIds).toEqual(["BTCUSDT", "ETHUSDT"]);
    });
  });

  it("buffers ticker pushes for subscribed symbols and only commits on a frame flush", async () => {
    const scheduler = createManualScheduler();
    const sockets: FakeSocket[] = [];

    renderHook(() =>
      useWindowedSymbolFeed(
        {
          createSocket: () => {
            const socket = new FakeSocket();
            sockets.push(socket);
            return socket;
          },
          debounceMs: 10,
        },
        scheduler,
      ),
    );

    sockets[0]!.onopen?.();
    expect(useWindowedSymbolStore.getState().connectionState).toBe("disconnected");

    sockets[0]!.onmessage?.({ data: JSON.stringify({ e: "24hrTicker", s: "BTCUSDT", c: "105", P: "5" }) });

    await waitFor(() => {
      scheduler.runFrames();
      expect(useWindowedSymbolStore.getState().connectionState).toBe("live");
    });

    expect(useWindowedSymbolStore.getState().symbols.BTCUSDT).toEqual({ price: 105, changePercent: 5 });
  });

  it("setVisibleSymbols drives SUBSCRIBE messages after the debounce settles", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const scheduler = createManualScheduler();
    const sockets: FakeSocket[] = [];

    const { result } = renderHook(() =>
      useWindowedSymbolFeed(
        {
          createSocket: () => {
            const socket = new FakeSocket();
            sockets.push(socket);
            return socket;
          },
          debounceMs: 200,
        },
        scheduler,
      ),
    );

    sockets[0]!.onopen?.();

    act(() => {
      result.current.setVisibleSymbols(["BTCUSDT", "ETHUSDT"]);
    });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(sockets[0]!.sent).toHaveLength(1);
    expect(JSON.parse(sockets[0]!.sent[0]!)).toMatchObject({
      method: "SUBSCRIBE",
      params: ["btcusdt@ticker", "ethusdt@ticker"],
    });

    vi.useRealTimers();
  });
});
