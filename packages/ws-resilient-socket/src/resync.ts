import { checkDiffContinuity, isValidFirstDiffAfterSnapshot } from "./sequenceGap";
import type { DepthDiff, DepthSnapshot } from "./types";

export type ResyncResult =
  | { status: "ok"; diffsToApply: DepthDiff[] }
  | { status: "gap" };

/**
 * Reconciles diffs buffered while a REST snapshot fetch was in flight
 * against the snapshot that landed. Matches Binance's documented
 * reconnection procedure: drop diffs older than the snapshot, require the
 * first remaining diff to straddle the snapshot boundary, then replay the
 * rest in order — bailing out with "gap" the moment continuity breaks so
 * the caller knows to re-fetch a snapshot rather than apply a corrupt book.
 */
export function reconcileBufferedDiffs(snapshot: DepthSnapshot, bufferedDiffs: DepthDiff[]): ResyncResult {
  const candidates = bufferedDiffs.filter((diff) => diff.finalUpdateId > snapshot.lastUpdateId);
  if (candidates.length === 0) {
    return { status: "ok", diffsToApply: [] };
  }

  const [first, ...rest] = candidates as [DepthDiff, ...DepthDiff[]];
  if (!isValidFirstDiffAfterSnapshot(snapshot, first)) {
    return { status: "gap" };
  }

  const diffsToApply: DepthDiff[] = [first];
  let lastFinalUpdateId = first.finalUpdateId;
  for (const diff of rest) {
    const continuity = checkDiffContinuity(lastFinalUpdateId, diff);
    if (continuity === "gap") {
      return { status: "gap" };
    }
    if (continuity === "stale") {
      continue;
    }
    diffsToApply.push(diff);
    lastFinalUpdateId = diff.finalUpdateId;
  }
  return { status: "ok", diffsToApply };
}
