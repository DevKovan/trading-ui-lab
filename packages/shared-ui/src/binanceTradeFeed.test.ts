import { describe, expect, it } from "vitest";
import { createBinanceTradeConfig, parseBinanceTradeMessage } from "./binanceTradeFeed";

describe("parseBinanceTradeMessage", () => {
  it("maps a buyer-taker trade (m: false) to side 'buy'", () => {
    const raw = JSON.stringify({ e: "trade", t: 12345, p: "64512.34", q: "0.28410000", T: 1700000000000, m: false });

    expect(parseBinanceTradeMessage(raw)).toEqual({
      id: 12345,
      price: 64512.34,
      size: 0.2841,
      side: "buy",
      timestamp: 1700000000000,
    });
  });

  it("maps a seller-taker trade (m: true) to side 'sell'", () => {
    const raw = JSON.stringify({ e: "trade", t: 12346, p: "64513.01", q: "0.10240000", T: 1700000000100, m: true });

    expect(parseBinanceTradeMessage(raw)).toEqual({
      id: 12346,
      price: 64513.01,
      size: 0.1024,
      side: "sell",
      timestamp: 1700000000100,
    });
  });
});

describe("createBinanceTradeConfig", () => {
  it("builds a lowercase symbol WS URL on the trade stream", () => {
    const config = createBinanceTradeConfig("BTCUSDT");
    expect(config.wsUrl).toBe("wss://data-stream.binance.vision/ws/btcusdt@trade");
  });

  it("bounds the buffered trades to 100", () => {
    const config = createBinanceTradeConfig("BTCUSDT");
    expect(config.maxItems).toBe(100);
  });

  it("parses messages through parseBinanceTradeMessage", () => {
    const config = createBinanceTradeConfig("BTCUSDT");
    const raw = JSON.stringify({ e: "trade", t: 1, p: "100", q: "1", T: 0, m: false });
    expect(config.parseMessage(raw)).toEqual({ id: 1, price: 100, size: 1, side: "buy", timestamp: 0 });
  });
});
