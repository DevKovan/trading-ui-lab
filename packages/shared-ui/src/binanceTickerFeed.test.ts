import { describe, expect, it } from "vitest";
import { createBinanceTickerStreamConfig, parseBinanceTickerArrayMessage } from "./binanceTickerFeed";

describe("parseBinanceTickerArrayMessage", () => {
  it("parses a batch of mini-ticker entries into TickerUpdate[], deriving changePercent from open/close", () => {
    const raw = JSON.stringify([
      { e: "24hrMiniTicker", s: "BTCUSDT", c: "65000", o: "64000" },
      { e: "24hrMiniTicker", s: "ETHUSDT", c: "3400", o: "3500" },
    ]);

    const result = parseBinanceTickerArrayMessage(raw);

    expect(result[0]!.symbol).toBe("BTCUSDT");
    expect(result[0]!.price).toBe(65000);
    expect(result[0]!.changePercent).toBeCloseTo(1.5625, 4);

    expect(result[1]!.symbol).toBe("ETHUSDT");
    expect(result[1]!.price).toBe(3400);
    expect(result[1]!.changePercent).toBeCloseTo(-2.857, 3);
  });

  it("parses an empty batch", () => {
    expect(parseBinanceTickerArrayMessage("[]")).toEqual([]);
  });

  it("does not divide by zero for a zero open price", () => {
    const raw = JSON.stringify([{ e: "24hrMiniTicker", s: "NEWUSDT", c: "1", o: "0" }]);
    expect(parseBinanceTickerArrayMessage(raw)).toEqual([{ symbol: "NEWUSDT", price: 1, changePercent: 0 }]);
  });
});

describe("createBinanceTickerStreamConfig", () => {
  it("points at the combined all-market mini-ticker stream with a single-item buffer", () => {
    const config = createBinanceTickerStreamConfig();
    expect(config.wsUrl).toBe("wss://data-stream.binance.vision/ws/!miniTicker@arr");
    expect(config.maxItems).toBe(1);
  });
});
