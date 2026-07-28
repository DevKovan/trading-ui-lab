import { describe, expect, it } from "vitest";
import {
  buildSubscribeMessage,
  buildUnsubscribeMessage,
  parseWindowedTickerMessage,
  symbolToTickerStream,
} from "./windowedTickerFeed";

describe("parseWindowedTickerMessage", () => {
  it("parses a full 24hrTicker push into a TickerUpdate, using P directly", () => {
    const raw = JSON.stringify({ e: "24hrTicker", s: "BTCUSDT", c: "64512.34", P: "1.87" });
    expect(parseWindowedTickerMessage(raw)).toEqual({ symbol: "BTCUSDT", price: 64512.34, changePercent: 1.87 });
  });

  it("returns null for a SUBSCRIBE/UNSUBSCRIBE ack", () => {
    expect(parseWindowedTickerMessage(JSON.stringify({ result: null, id: 1 }))).toBeNull();
  });
});

describe("symbolToTickerStream", () => {
  it("lowercases the symbol and appends @ticker", () => {
    expect(symbolToTickerStream("BTCUSDT")).toBe("btcusdt@ticker");
  });
});

describe("buildSubscribeMessage / buildUnsubscribeMessage", () => {
  it("builds one SUBSCRIBE covering every given symbol's stream name", () => {
    expect(buildSubscribeMessage(["BTCUSDT", "ETHUSDT"], 7)).toEqual({
      method: "SUBSCRIBE",
      params: ["btcusdt@ticker", "ethusdt@ticker"],
      id: 7,
    });
  });

  it("builds one UNSUBSCRIBE covering every given symbol's stream name", () => {
    expect(buildUnsubscribeMessage(["BNBUSDT"], 3)).toEqual({
      method: "UNSUBSCRIBE",
      params: ["bnbusdt@ticker"],
      id: 3,
    });
  });
});
