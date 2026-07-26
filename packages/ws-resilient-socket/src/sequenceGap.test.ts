import { describe, expect, it } from "vitest";
import { checkDiffContinuity, isValidFirstDiffAfterSnapshot } from "./sequenceGap";
import type { DepthDiff, DepthSnapshot } from "./types";

const diff = (firstUpdateId: number, finalUpdateId: number): DepthDiff => ({
  firstUpdateId,
  finalUpdateId,
  bids: [],
  asks: [],
});

describe("checkDiffContinuity", () => {
  it("applies a diff that picks up exactly where the last one left off", () => {
    expect(checkDiffContinuity(100, diff(101, 105))).toBe("applies");
  });

  it("flags stale when the diff's final id doesn't move past the last applied id", () => {
    expect(checkDiffContinuity(100, diff(90, 100))).toBe("stale");
    expect(checkDiffContinuity(100, diff(95, 98))).toBe("stale");
  });

  it("flags a gap when at least one update id was skipped", () => {
    expect(checkDiffContinuity(100, diff(103, 108))).toBe("gap");
  });
});

describe("isValidFirstDiffAfterSnapshot", () => {
  const snapshot: DepthSnapshot = { lastUpdateId: 150, bids: [], asks: [] };

  it("accepts a diff that straddles the snapshot's lastUpdateId", () => {
    expect(isValidFirstDiffAfterSnapshot(snapshot, diff(148, 152))).toBe(true);
  });

  it("rejects a diff that ends before the snapshot boundary", () => {
    expect(isValidFirstDiffAfterSnapshot(snapshot, diff(140, 149))).toBe(false);
  });

  it("rejects a diff that starts after the snapshot boundary, leaving a gap", () => {
    expect(isValidFirstDiffAfterSnapshot(snapshot, diff(152, 155))).toBe(false);
  });
});
