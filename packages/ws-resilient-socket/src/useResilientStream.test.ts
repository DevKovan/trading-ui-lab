// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { WebSocketLike } from "./websocket";
import { useResilientStream } from "./useResilientStream";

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
}

describe("useResilientStream", () => {
  it("connects on mount and reflects newly received items", async () => {
    const sockets: FakeSocket[] = [];
    const { result } = renderHook(() =>
      useResilientStream<FakeItem>({
        wsUrl: "ws://test",
        parseMessage: (raw) => JSON.parse(raw) as FakeItem,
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

    sockets[0]!.onmessage?.({ data: JSON.stringify({ id: 1 }) });
    await waitFor(() => expect(result.current.items).toEqual([{ id: 1 }]));
  });

  it("disconnects the socket on unmount", async () => {
    const sockets: FakeSocket[] = [];
    const { unmount } = renderHook(() =>
      useResilientStream<FakeItem>({
        wsUrl: "ws://test",
        parseMessage: (raw) => JSON.parse(raw) as FakeItem,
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
