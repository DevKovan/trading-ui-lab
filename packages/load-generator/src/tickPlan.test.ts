import { describe, expect, it } from "vitest";
import { computeTickPlan } from "./tickPlan";

describe("computeTickPlan", () => {
  it("hits every PLAN.md benchmark rate exactly at the default 50 ticks/sec", () => {
    expect(computeTickPlan(100)).toEqual({ tickIntervalMs: 20, messagesPerTick: 2 });
    expect(computeTickPlan(500)).toEqual({ tickIntervalMs: 20, messagesPerTick: 10 });
    expect(computeTickPlan(2000)).toEqual({ tickIntervalMs: 20, messagesPerTick: 40 });
    expect(computeTickPlan(5000)).toEqual({ tickIntervalMs: 20, messagesPerTick: 100 });
  });

  it("actual emitted rate (messagesPerTick * ticksPerSecond) matches the requested rate for each level", () => {
    for (const rate of [100, 500, 2000, 5000]) {
      const plan = computeTickPlan(rate);
      const ticksPerSecond = 1000 / plan.tickIntervalMs;
      expect(plan.messagesPerTick * ticksPerSecond).toBe(rate);
    }
  });

  it("clamps to at least 1 message per tick for a rate below ticksPerSecond", () => {
    expect(computeTickPlan(10, 50).messagesPerTick).toBe(1);
  });

  it("rounds to the nearest whole message per tick for a rate that doesn't divide evenly", () => {
    // 517 / 50 = 10.34 -> rounds to 10
    expect(computeTickPlan(517, 50).messagesPerTick).toBe(10);
  });

  it("respects a custom ticksPerSecond", () => {
    expect(computeTickPlan(1000, 100)).toEqual({ tickIntervalMs: 10, messagesPerTick: 10 });
  });

  it("throws for a non-positive rate", () => {
    expect(() => computeTickPlan(0)).toThrow();
    expect(() => computeTickPlan(-5)).toThrow();
  });
});
