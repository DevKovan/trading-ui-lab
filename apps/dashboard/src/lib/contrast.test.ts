import { describe, expect, it } from "vitest";
import { contrastRatio, parseHsl } from "./contrast";

describe("parseHsl", () => {
  it("parses a shadcn-style H S% L% token value", () => {
    expect(parseHsl("222 47% 11%")).toEqual({ h: 222, s: 47, l: 11 });
  });

  it("throws on an unrecognized format", () => {
    expect(() => parseHsl("not a color")).toThrow();
  });
});

describe("contrastRatio", () => {
  it("is 21:1 for pure black on pure white", () => {
    const black = parseHsl("0 0% 0%");
    const white = parseHsl("0 0% 100%");
    expect(contrastRatio(black, white)).toBeCloseTo(21, 0);
  });

  it("is 1:1 for identical colors", () => {
    const color = parseHsl("142 71% 30%");
    expect(contrastRatio(color, color)).toBeCloseTo(1, 5);
  });

  it("is symmetric regardless of argument order", () => {
    const a = parseHsl("0 72% 42%");
    const b = parseHsl("0 0% 98%");
    expect(contrastRatio(a, b)).toBeCloseTo(contrastRatio(b, a), 10);
  });
});
