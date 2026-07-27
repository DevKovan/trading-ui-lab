import { describe, expect, it } from "vitest";
import { formatTradeTime } from "./formatTradeTime";

describe("formatTradeTime", () => {
  it("zero-pads hours, minutes, and seconds", () => {
    const time = new Date(2024, 0, 1, 9, 5, 3).getTime();
    expect(formatTradeTime(time)).toBe("09:05:03");
  });

  it("formats a time with no padding needed", () => {
    const time = new Date(2024, 0, 1, 23, 59, 59).getTime();
    expect(formatTradeTime(time)).toBe("23:59:59");
  });

  it("pads midnight correctly", () => {
    const time = new Date(2024, 0, 1, 0, 0, 0).getTime();
    expect(formatTradeTime(time)).toBe("00:00:00");
  });
});
