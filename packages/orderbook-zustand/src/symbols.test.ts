import { describe, expect, it } from "vitest";
import { AVAILABLE_SYMBOLS, DEFAULT_SYMBOL } from "./symbols";

describe("AVAILABLE_SYMBOLS", () => {
  it("has no duplicate symbols", () => {
    const symbols = AVAILABLE_SYMBOLS.map((s) => s.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
  });

  it("every entry's symbol is base+quote concatenated, matching Binance's format", () => {
    for (const s of AVAILABLE_SYMBOLS) {
      expect(s.symbol).toBe(`${s.base}${s.quote}`);
    }
  });

  it("defaults to the first (most popular) entry", () => {
    expect(DEFAULT_SYMBOL).toBe(AVAILABLE_SYMBOLS[0]);
  });
});
