import { describe, expect, it } from "vitest";
import { computeBackoffDelay } from "./backoff";

describe("computeBackoffDelay", () => {
  it("returns 0 at attempt 0 with a random() that always returns 0", () => {
    expect(computeBackoffDelay(0, { random: () => 0 })).toBe(0);
  });

  it("scales exponentially with attempt count at max jitter", () => {
    const opts = { baseDelayMs: 100, factor: 2, maxDelayMs: 100_000, random: () => 1 };
    expect(computeBackoffDelay(0, opts)).toBe(100);
    expect(computeBackoffDelay(1, opts)).toBe(200);
    expect(computeBackoffDelay(2, opts)).toBe(400);
    expect(computeBackoffDelay(3, opts)).toBe(800);
  });

  it("caps at maxDelayMs even for large attempt counts", () => {
    const opts = { baseDelayMs: 250, factor: 2, maxDelayMs: 5_000, random: () => 1 };
    expect(computeBackoffDelay(20, opts)).toBe(5_000);
  });

  it("jitters within [0, cappedExponential]", () => {
    const opts = { baseDelayMs: 1_000, factor: 2, maxDelayMs: 10_000, random: () => 0.5 };
    // attempt 1 -> capped exponential = 2000, half of that = 1000
    expect(computeBackoffDelay(1, opts)).toBe(1_000);
  });
});
