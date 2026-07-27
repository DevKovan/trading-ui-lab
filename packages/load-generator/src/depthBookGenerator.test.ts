import { checkDiffContinuity } from "@trading-ui-lab/ws-resilient-socket";
import { describe, expect, it } from "vitest";
import { createSyntheticBook, nextDiff, snapshotFromState } from "./depthBookGenerator";

describe("createSyntheticBook", () => {
  it("builds levelCount levels on each side", () => {
    const state = createSyntheticBook({ levelCount: 10 });
    expect(state.bids.size).toBe(10);
    expect(state.asks.size).toBe(10);
  });

  it("centers bids below basePrice and asks at/above it", () => {
    const state = createSyntheticBook({ levelCount: 5, basePrice: 100, tickSize: 1 });
    for (const price of state.bids.keys()) {
      expect(price).toBeLessThan(100);
    }
    for (const price of state.asks.keys()) {
      expect(price).toBeGreaterThanOrEqual(100);
    }
  });

  it("snapshotFromState reports the current lastUpdateId and levels", () => {
    const state = createSyntheticBook({ levelCount: 3 });
    const snapshot = snapshotFromState(state);
    expect(snapshot.lastUpdateId).toBe(state.lastUpdateId);
    expect(snapshot.bids).toHaveLength(3);
    expect(snapshot.asks).toHaveLength(3);
  });
});

describe("nextDiff", () => {
  it("advances lastUpdateId by exactly 1 per call", () => {
    const state = createSyntheticBook({ levelCount: 5 });
    const startId = state.lastUpdateId;
    nextDiff(state);
    expect(state.lastUpdateId).toBe(startId + 1);
    nextDiff(state);
    expect(state.lastUpdateId).toBe(startId + 2);
  });

  it("returns firstUpdateId === finalUpdateId === the new lastUpdateId", () => {
    const state = createSyntheticBook({ levelCount: 5 });
    const diff = nextDiff(state);
    expect(diff.firstUpdateId).toBe(diff.finalUpdateId);
    expect(diff.finalUpdateId).toBe(state.lastUpdateId);
  });

  it("never emits a zero size (which the real feed treats as level removal)", () => {
    const state = createSyntheticBook({ levelCount: 10 });
    for (let i = 0; i < 200; i++) {
      const diff = nextDiff(state);
      for (const level of [...diff.bids, ...diff.asks]) {
        expect(level.size).toBeGreaterThan(0);
      }
    }
  });

  it("only perturbs prices that already exist in the book", () => {
    const state = createSyntheticBook({ levelCount: 10 });
    const bidPrices = new Set(state.bids.keys());
    const askPrices = new Set(state.asks.keys());
    for (let i = 0; i < 50; i++) {
      const diff = nextDiff(state);
      for (const level of diff.bids) {
        expect(bidPrices.has(level.price)).toBe(true);
      }
      for (const level of diff.asks) {
        expect(askPrices.has(level.price)).toBe(true);
      }
    }
  });

  it("produces a diff sequence that ws-resilient-socket's continuity check accepts as 'applies', never 'gap'", () => {
    const state = createSyntheticBook({ levelCount: 10 });
    let lastApplied = state.lastUpdateId;
    for (let i = 0; i < 100; i++) {
      const diff = nextDiff(state);
      expect(checkDiffContinuity(lastApplied, diff)).toBe("applies");
      lastApplied = diff.finalUpdateId;
    }
  });

  it("is deterministic given an injected RNG, for reproducible test runs", () => {
    const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    function makeRandom(): () => number {
      let i = 0;
      return () => values[i++ % values.length]!;
    }

    const stateA = createSyntheticBook({ levelCount: 5, random: makeRandom() });
    const stateB = createSyntheticBook({ levelCount: 5, random: makeRandom() });
    const diffA = nextDiff(stateA);
    const diffB = nextDiff(stateB);
    expect(diffA).toEqual(diffB);
  });
});
