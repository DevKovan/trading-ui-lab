import type { WebSocketLike } from "@trading-ui-lab/ws-resilient-socket";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWindowedSocketManager, type WindowedSocketEvent } from "./windowedSocketManager";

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

describe("createWindowedSocketManager", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function setup() {
    const sockets: FakeSocket[] = [];
    const events: WindowedSocketEvent[] = [];
    const manager = createWindowedSocketManager({
      wsUrl: "wss://test/ws",
      createSocket: () => {
        const socket = new FakeSocket();
        sockets.push(socket);
        return socket;
      },
      backoffOptions: { baseDelayMs: 100, factor: 1, random: () => 1 },
    });
    manager.subscribe((event) => events.push(event));
    return { manager, sockets, events };
  }

  it("emits connecting then live, and an opened event, on a successful connect", () => {
    const { manager, sockets, events } = setup();
    manager.connect();
    expect(events).toContainEqual({ type: "connectionState", state: "connecting" });

    sockets[0]!.onopen?.();

    expect(events).toContainEqual({ type: "connectionState", state: "live" });
    expect(events).toContainEqual({ type: "opened" });
  });

  it("parses inbound ticker pushes into ticker events", () => {
    const { manager, sockets, events } = setup();
    manager.connect();
    sockets[0]!.onopen?.();

    sockets[0]!.onmessage?.({ data: JSON.stringify({ e: "24hrTicker", s: "BTCUSDT", c: "100", P: "1" }) });

    expect(events).toContainEqual({ type: "ticker", update: { symbol: "BTCUSDT", price: 100, changePercent: 1 } });
  });

  it("ignores a SUBSCRIBE ack message", () => {
    const { manager, sockets, events } = setup();
    manager.connect();
    sockets[0]!.onopen?.();
    events.length = 0;

    sockets[0]!.onmessage?.({ data: JSON.stringify({ result: null, id: 1 }) });

    expect(events).toEqual([]);
  });

  it("sendSubscribe/sendUnsubscribe write one batched JSON-RPC message each to the socket", () => {
    const { manager, sockets } = setup();
    manager.connect();
    sockets[0]!.onopen?.();

    manager.sendSubscribe(["BTCUSDT", "ETHUSDT"]);
    manager.sendUnsubscribe(["BNBUSDT"]);

    expect(sockets[0]!.sent).toHaveLength(2);
    expect(JSON.parse(sockets[0]!.sent[0]!)).toEqual({
      method: "SUBSCRIBE",
      params: ["btcusdt@ticker", "ethusdt@ticker"],
      id: expect.any(Number),
    });
    expect(JSON.parse(sockets[0]!.sent[1]!)).toEqual({
      method: "UNSUBSCRIBE",
      params: ["bnbusdt@ticker"],
      id: expect.any(Number),
    });
  });

  it("sendSubscribe/sendUnsubscribe are no-ops for an empty symbol list", () => {
    const { manager, sockets } = setup();
    manager.connect();
    sockets[0]!.onopen?.();

    manager.sendSubscribe([]);
    manager.sendUnsubscribe([]);

    expect(sockets[0]!.sent).toHaveLength(0);
  });

  it("reconnects with backoff after a close, and re-opens with a fresh opened event", () => {
    const { manager, sockets, events } = setup();
    manager.connect();
    sockets[0]!.onopen?.();
    events.length = 0;

    sockets[0]!.onclose?.();
    expect(events).toContainEqual({ type: "connectionState", state: "reconnecting" });

    vi.advanceTimersByTime(100);
    expect(sockets).toHaveLength(2);

    sockets[1]!.onopen?.();
    expect(events).toContainEqual({ type: "connectionState", state: "live" });
    expect(events).toContainEqual({ type: "opened" });
  });

  it("disconnect closes the socket, cancels a pending reconnect, and emits disconnected", () => {
    const { manager, sockets, events } = setup();
    manager.connect();
    sockets[0]!.onopen?.();
    sockets[0]!.onclose?.();

    manager.disconnect();

    expect(sockets[0]!.closed).toBe(true);
    expect(events).toContainEqual({ type: "connectionState", state: "disconnected" });

    vi.advanceTimersByTime(100_000);
    expect(sockets).toHaveLength(1);
  });
});
