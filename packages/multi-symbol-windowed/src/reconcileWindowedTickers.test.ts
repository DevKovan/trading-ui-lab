import { describe, expect, it } from "vitest";
import { applyWindowedTickerUpdates } from "./reconcileWindowedTickers";

describe("applyWindowedTickerUpdates", () => {
  it("merges updates into the symbol map", () => {
    const result = applyWindowedTickerUpdates(
      { BTCUSDT: { price: 100, changePercent: 1 } },
      [{ symbol: "BTCUSDT", price: 101, changePercent: 1.5 }],
    );
    expect(result).toEqual({ BTCUSDT: { price: 101, changePercent: 1.5 } });
  });

  it("preserves object identity for a symbol whose update didn't actually change anything", () => {
    const prev = { BTCUSDT: { price: 100, changePercent: 1 } };
    const result = applyWindowedTickerUpdates(prev, [{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    expect(result).toBe(prev);
    expect(result.BTCUSDT).toBe(prev.BTCUSDT);
  });

  it("preserves identity of untouched entries while updating a changed one", () => {
    const prev = {
      BTCUSDT: { price: 100, changePercent: 1 },
      ETHUSDT: { price: 50, changePercent: -1 },
    };
    const result = applyWindowedTickerUpdates(prev, [{ symbol: "BTCUSDT", price: 105, changePercent: 5 }]);

    expect(result).not.toBe(prev);
    expect(result.BTCUSDT).not.toBe(prev.BTCUSDT);
    expect(result.ETHUSDT).toBe(prev.ETHUSDT);
  });

  it("returns the same reference for an empty batch", () => {
    const prev = { BTCUSDT: { price: 100, changePercent: 1 } };
    expect(applyWindowedTickerUpdates(prev, [])).toBe(prev);
  });
});
