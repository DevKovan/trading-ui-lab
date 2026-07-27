import { describe, expect, it } from "vitest";
import { applyTickerUpdates } from "./reconcileSymbols";

describe("applyTickerUpdates", () => {
  it("adds new symbols and returns a sorted id list", () => {
    const { symbols, symbolIds } = applyTickerUpdates({}, [], [
      { symbol: "ETHUSDT", price: 3456.78, changePercent: -1 },
      { symbol: "BTCUSDT", price: 64512.34, changePercent: 1 },
    ]);

    expect(symbolIds).toEqual(["BTCUSDT", "ETHUSDT"]);
    expect(symbols).toEqual({
      BTCUSDT: { price: 64512.34, changePercent: 1 },
      ETHUSDT: { price: 3456.78, changePercent: -1 },
    });
  });

  it("preserves object identity for symbols that didn't change", () => {
    const first = applyTickerUpdates({}, [], [{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    const second = applyTickerUpdates(first.symbols, first.symbolIds, [
      { symbol: "BTCUSDT", price: 100, changePercent: 1 },
      { symbol: "ETHUSDT", price: 50, changePercent: 2 },
    ]);

    expect(second.symbols.BTCUSDT).toBe(first.symbols.BTCUSDT);
    expect(second.symbols.ETHUSDT).not.toBe(first.symbols.BTCUSDT);
  });

  it("reuses the previous symbolIds reference when no new symbol appears", () => {
    const first = applyTickerUpdates({}, [], [{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    const second = applyTickerUpdates(first.symbols, first.symbolIds, [
      { symbol: "BTCUSDT", price: 101, changePercent: 1.5 },
    ]);

    expect(second.symbolIds).toBe(first.symbolIds);
    expect(second.symbols).not.toBe(first.symbols);
  });

  it("reuses both references entirely for a batch with no actual changes", () => {
    const first = applyTickerUpdates({}, [], [{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    const second = applyTickerUpdates(first.symbols, first.symbolIds, [
      { symbol: "BTCUSDT", price: 100, changePercent: 1 },
    ]);

    expect(second.symbols).toBe(first.symbols);
    expect(second.symbolIds).toBe(first.symbolIds);
  });

  it("returns the same references for an empty batch", () => {
    const first = applyTickerUpdates({}, [], [{ symbol: "BTCUSDT", price: 100, changePercent: 1 }]);
    const second = applyTickerUpdates(first.symbols, first.symbolIds, []);

    expect(second.symbols).toBe(first.symbols);
    expect(second.symbolIds).toBe(first.symbolIds);
  });
});
