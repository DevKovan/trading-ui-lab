import { describe, expect, it } from "vitest";
import { reconcileBufferedDiffs } from "./resync";
import type { DepthDiff, DepthSnapshot } from "./types";

const diff = (firstUpdateId: number, finalUpdateId: number): DepthDiff => ({
  firstUpdateId,
  finalUpdateId,
  bids: [],
  asks: [],
});

const snapshot: DepthSnapshot = { lastUpdateId: 100, bids: [], asks: [] };

describe("reconcileBufferedDiffs", () => {
  it("returns no diffs to apply when everything buffered predates the snapshot", () => {
    const result = reconcileBufferedDiffs(snapshot, [diff(80, 95), diff(90, 100)]);
    expect(result).toEqual({ status: "ok", diffsToApply: [] });
  });

  it("drops stale diffs and replays the rest in order once contiguous", () => {
    const buffered = [diff(90, 100), diff(95, 101), diff(102, 105)];
    const result = reconcileBufferedDiffs(snapshot, buffered);
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.diffsToApply.map((d) => d.finalUpdateId)).toEqual([101, 105]);
    }
  });

  it("reports a gap when the first surviving diff doesn't straddle the snapshot boundary", () => {
    const result = reconcileBufferedDiffs(snapshot, [diff(105, 110)]);
    expect(result).toEqual({ status: "gap" });
  });

  it("reports a gap when a later diff skips update ids", () => {
    const buffered = [diff(95, 101), diff(105, 110)];
    const result = reconcileBufferedDiffs(snapshot, buffered);
    expect(result).toEqual({ status: "gap" });
  });
});
