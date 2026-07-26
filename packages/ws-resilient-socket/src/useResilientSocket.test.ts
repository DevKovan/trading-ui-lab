// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { WebSocketLike } from "./socketManager";
import type { DepthSnapshot } from "./types";
import { useResilientSocket } from "./useResilientSocket";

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

describe("useResilientSocket", () => {
  it("connects on mount and reflects the live snapshot once synced", async () => {
    const sockets: FakeSocket[] = [];
    const { result } = renderHook(() =>
      useResilientSocket({
        wsUrl: "ws://test",
        fetchSnapshot: () => Promise.resolve(makeSnapshot()),
        parseMessage: (raw) => JSON.parse(raw),
        createSocket: () => {
          const socket = new FakeSocket();
          sockets.push(socket);
          return socket;
        },
      }),
    );

    expect(result.current.connectionState).toBe("connecting");
    sockets[0]!.onopen?.();

    await waitFor(() => expect(result.current.connectionState).toBe("live"));
    expect(result.current.bids).toEqual([{ price: 100, size: 1 }]);
  });

  it("disconnects the socket on unmount", async () => {
    const sockets: FakeSocket[] = [];
    const { unmount } = renderHook(() =>
      useResilientSocket({
        wsUrl: "ws://test",
        fetchSnapshot: () => Promise.resolve(makeSnapshot()),
        parseMessage: (raw) => JSON.parse(raw),
        createSocket: () => {
          const socket = new FakeSocket();
          sockets.push(socket);
          return socket;
        },
      }),
    );

    sockets[0]!.onopen?.();
    await waitFor(() => expect(sockets[0]!.onmessage).not.toBeNull());

    unmount();
    expect(sockets[0]!.closed).toBe(true);
  });
});
