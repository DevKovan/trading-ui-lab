import { describe, expect, it } from "vitest";
import { toHeikinAshi } from "./heikinAshi";

describe("toHeikinAshi", () => {
  it("computes the first candle's open as the average of its own open/close", () => {
    const [ha] = toHeikinAshi([{ time: 1, open: 100, high: 110, low: 90, close: 105 }]);

    expect(ha).toEqual({
      time: 1,
      open: 102.5, // (100 + 105) / 2
      close: 101.25, // (100 + 110 + 90 + 105) / 4
      high: 110, // max(110, 102.5, 101.25)
      low: 90, // min(90, 102.5, 101.25)
    });
  });

  it("derives each later candle's open from the previous HA candle, not the raw one", () => {
    const [, second] = toHeikinAshi([
      { time: 1, open: 100, high: 110, low: 90, close: 105 },
      { time: 2, open: 105, high: 115, low: 100, close: 108 },
    ]);

    // prevHaOpen=102.5, prevHaClose=101.25 -> haOpen = 101.875
    expect(second).toEqual({
      time: 2,
      open: 101.875,
      close: 107, // (105 + 115 + 100 + 108) / 4
      high: 115,
      low: 100,
    });
  });

  it("returns an empty array for an empty input", () => {
    expect(toHeikinAshi([])).toEqual([]);
  });
});
