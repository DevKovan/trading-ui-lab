import { afterEach, describe, expect, it, vi } from "vitest";
import { createBinanceDepthConfig, parseBinanceDiffMessage, parseBinanceSnapshot } from "./binanceDepthFeed";

describe("parseBinanceSnapshot", () => {
  it("maps string price/size tuples to numeric PriceLevel entries", () => {
    const result = parseBinanceSnapshot({
      lastUpdateId: 42,
      bids: [["100.50", "1.25000000"]],
      asks: [["100.60", "2.00000000"]],
    });

    expect(result).toEqual({
      lastUpdateId: 42,
      bids: [{ price: 100.5, size: 1.25 }],
      asks: [{ price: 100.6, size: 2 }],
    });
  });
});

describe("parseBinanceDiffMessage", () => {
  it("maps Binance's U/u/b/a fields to firstUpdateId/finalUpdateId/bids/asks", () => {
    const raw = JSON.stringify({
      e: "depthUpdate",
      U: 10,
      u: 15,
      b: [["100.00", "0.00000000"]],
      a: [["101.00", "3.50000000"]],
    });

    expect(parseBinanceDiffMessage(raw)).toEqual({
      firstUpdateId: 10,
      finalUpdateId: 15,
      bids: [{ price: 100, size: 0 }],
      asks: [{ price: 101, size: 3.5 }],
    });
  });
});

describe("createBinanceDepthConfig", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("builds a lowercase symbol WS URL on the depth@100ms stream", () => {
    const config = createBinanceDepthConfig("BTCUSDT");
    expect(config.wsUrl).toBe("wss://data-stream.binance.vision/ws/btcusdt@depth@100ms");
  });

  it("fetches the REST snapshot for the uppercased symbol and parses it", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          lastUpdateId: 1,
          bids: [["100.00", "1.00000000"]],
          asks: [["101.00", "1.00000000"]],
        }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const config = createBinanceDepthConfig("ethusdt");
    const snapshot = await config.fetchSnapshot();

    expect(fetchMock).toHaveBeenCalledWith("https://data-api.binance.vision/api/v3/depth?symbol=ETHUSDT&limit=1000");
    expect(snapshot).toEqual({
      lastUpdateId: 1,
      bids: [{ price: 100, size: 1 }],
      asks: [{ price: 101, size: 1 }],
    });
  });

  it("throws when the REST snapshot request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 429 }));

    const config = createBinanceDepthConfig("BTCUSDT");

    await expect(config.fetchSnapshot()).rejects.toThrow("429");
  });

  it("builds the WS URL against a benchmark override's wsBase instead of the real Binance host", () => {
    const config = createBinanceDepthConfig("BTCUSDT", {
      wsBase: "ws://localhost:8787",
      restBase: "http://localhost:8787/api/v3/depth",
    });

    expect(config.wsUrl).toBe("ws://localhost:8787/btcusdt@depth@100ms");
  });

  it("fetches the REST snapshot from a benchmark override's restBase instead of the real Binance host", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ lastUpdateId: 1, bids: [], asks: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const config = createBinanceDepthConfig("BTCUSDT", {
      wsBase: "ws://localhost:8787",
      restBase: "http://localhost:8787/api/v3/depth",
    });
    await config.fetchSnapshot();

    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8787/api/v3/depth?symbol=BTCUSDT&limit=1000");
  });
});
