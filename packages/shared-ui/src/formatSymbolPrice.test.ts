import { describe, expect, it } from "vitest";
import { formatSymbolPrice } from "./formatSymbolPrice";

describe("formatSymbolPrice", () => {
  it("uses 2 decimals for prices at or above 1", () => {
    expect(formatSymbolPrice(64512.3)).toBe("64512.30");
    expect(formatSymbolPrice(1)).toBe("1.00");
  });

  it("uses 4 decimals for prices between 0.01 and 1", () => {
    expect(formatSymbolPrice(0.4213)).toBe("0.4213");
  });

  it("uses 8 decimals for sub-cent prices", () => {
    expect(formatSymbolPrice(0.00000123)).toBe("0.00000123");
  });

  it("formats zero without falling into the sub-cent branch", () => {
    expect(formatSymbolPrice(0)).toBe("0.00");
  });
});
