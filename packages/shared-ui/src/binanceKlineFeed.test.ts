import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchKlines, getKlineWsUrl, parseBinanceKlineMessage, parseBinanceRestKline } from "./binanceKlineFeed";

describe("parseBinanceRestKline", () => {
  it("maps a REST kline tuple to a Candle in UTC seconds", () => {
    const raw: [number, string, string, string, string, string] = [
      1700000000000,
      "64500.00",
      "64600.50",
      "64400.10",
      "64550.25",
      "12.5",
    ];

    expect(parseBinanceRestKline(raw)).toEqual({
      time: 1700000000,
      open: 64500,
      high: 64600.5,
      low: 64400.1,
      close: 64550.25,
    });
  });
});

describe("parseBinanceKlineMessage", () => {
  it("maps a WS kline message to a Candle + isFinal flag", () => {
    const raw = JSON.stringify({
      e: "kline",
      k: { t: 1700000000000, o: "64500.00", h: "64600.50", l: "64400.10", c: "64550.25", x: false },
    });

    expect(parseBinanceKlineMessage(raw)).toEqual({
      candle: { time: 1700000000, open: 64500, high: 64600.5, low: 64400.1, close: 64550.25 },
      isFinal: false,
    });
  });

  it("reports isFinal: true when Binance closes the interval", () => {
    const raw = JSON.stringify({
      e: "kline",
      k: { t: 1700000000000, o: "1", h: "1", l: "1", c: "1", x: true },
    });

    expect(parseBinanceKlineMessage(raw).isFinal).toBe(true);
  });
});

describe("getKlineWsUrl", () => {
  it("builds a lowercase symbol URL on the requested interval", () => {
    expect(getKlineWsUrl("BTCUSDT", "1m")).toBe("wss://data-stream.binance.vision/ws/btcusdt@kline_1m");
  });
});

describe("fetchKlines", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches and parses klines for the uppercased symbol", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([[1700000000000, "1", "2", "0.5", "1.5", "10"]]),
    });
    vi.stubGlobal("fetch", fetchMock);

    const candles = await fetchKlines("btcusdt", "1m", { limit: 50 });

    expect(fetchMock).toHaveBeenCalledWith("https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=50");
    expect(candles).toEqual([{ time: 1700000000, open: 1, high: 2, low: 0.5, close: 1.5 }]);
  });

  it("includes endTime (in ms, minus 1) when paging backward", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });
    vi.stubGlobal("fetch", fetchMock);

    await fetchKlines("BTCUSDT", "1m", { limit: 100, endTime: 1700000000 });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=100&endTime=1699999999999",
    );
  });

  it("throws when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    await expect(fetchKlines("BTCUSDT", "1m")).rejects.toThrow("500");
  });
});
