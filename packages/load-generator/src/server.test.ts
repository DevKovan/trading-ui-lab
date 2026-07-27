import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { startLoadGeneratorServer, type LoadGeneratorServer } from "./server";

describe("startLoadGeneratorServer", () => {
  let server: LoadGeneratorServer | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
  });

  it("serves a REST snapshot matching the Binance /api/v3/depth shape", async () => {
    server = await startLoadGeneratorServer({ port: 0, rateMsgPerSec: 100 });

    const response = await fetch(`http://localhost:${server.port}/api/v3/depth?symbol=BTCUSDT&limit=1000`);
    expect(response.ok).toBe(true);
    const body = (await response.json()) as { lastUpdateId: number; bids: [string, string][]; asks: [string, string][] };

    expect(typeof body.lastUpdateId).toBe("number");
    expect(body.bids.length).toBeGreaterThan(0);
    expect(body.asks.length).toBeGreaterThan(0);
    expect(typeof body.bids[0]?.[0]).toBe("string");
  });

  it("streams depthUpdate-shaped messages at roughly the configured rate", async () => {
    server = await startLoadGeneratorServer({ port: 0, rateMsgPerSec: 500 });

    const messages: unknown[] = [];
    const socket = new WebSocket(`ws://localhost:${server.port}/btcusdt@depth@100ms`);

    await new Promise<void>((resolve, reject) => {
      socket.on("open", resolve);
      socket.on("error", reject);
    });
    socket.on("message", (data) => {
      messages.push(JSON.parse(data.toString()));
    });

    await new Promise((resolve) => setTimeout(resolve, 500));
    socket.close();

    // At 500 msg/sec over ~500ms, expect well over 100 messages — a loose
    // bound (not asserting close to 250) since CI runners can be slow/
    // throttled and this is a smoke test for "the stream works and looks
    // right", not a precision timing test (that's tickPlan.test.ts's job).
    expect(messages.length).toBeGreaterThan(100);

    const first = messages[0] as { e: string; U: number; u: number; b: unknown[]; a: unknown[] };
    expect(first.e).toBe("depthUpdate");
    expect(typeof first.U).toBe("number");
    expect(typeof first.u).toBe("number");
    expect(Array.isArray(first.b)).toBe(true);
    expect(Array.isArray(first.a)).toBe(true);
  });

  it("does not emit messages when no client is connected", async () => {
    server = await startLoadGeneratorServer({ port: 0, rateMsgPerSec: 5000 });
    // No assertion beyond "doesn't throw" — this just exercises the
    // wss.clients.size === 0 early-return path in the tick handler.
    await new Promise((resolve) => setTimeout(resolve, 100));
  });
});
