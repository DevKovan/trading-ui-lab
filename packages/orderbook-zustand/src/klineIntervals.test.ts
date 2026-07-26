import { describe, expect, it } from "vitest";
import { intervalToSeconds } from "./klineIntervals";

describe("intervalToSeconds", () => {
  it("converts minute intervals", () => {
    expect(intervalToSeconds("1m")).toBe(60);
    expect(intervalToSeconds("15m")).toBe(900);
  });

  it("converts hour intervals", () => {
    expect(intervalToSeconds("1h")).toBe(3600);
    expect(intervalToSeconds("4h")).toBe(14400);
  });

  it("throws on an unrecognized interval", () => {
    expect(() => intervalToSeconds("1d")).toThrow();
  });
});
