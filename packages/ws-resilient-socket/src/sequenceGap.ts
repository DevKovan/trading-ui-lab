import type { DepthDiff, DepthSnapshot } from "./types";

export type DiffContinuity = "applies" | "stale" | "gap";

/**
 * Classifies an incoming diff against the last applied updateId, per
 * Binance's documented diff-depth resync procedure:
 * https://binance-docs.github.io/apidocs/spot/en/#how-to-manage-a-local-order-book-correctly
 *
 * - "stale": the diff is older than what's already applied — drop it.
 * - "gap": at least one event was missed between the last diff and this one
 *   — the local book is no longer trustworthy, resync required.
 * - "applies": contiguous with the last applied diff.
 */
export function checkDiffContinuity(previousFinalUpdateId: number, diff: DepthDiff): DiffContinuity {
  if (diff.finalUpdateId <= previousFinalUpdateId) {
    return "stale";
  }
  if (diff.firstUpdateId > previousFinalUpdateId + 1) {
    return "gap";
  }
  return "applies";
}

/**
 * The first diff applied on top of a fresh snapshot has a looser rule than
 * steady-state continuity: it must merely straddle the snapshot's
 * lastUpdateId, not start exactly one after it (Binance's buffered events
 * span a range, only one of which needs to cover the snapshot boundary).
 */
export function isValidFirstDiffAfterSnapshot(snapshot: DepthSnapshot, diff: DepthDiff): boolean {
  return diff.firstUpdateId <= snapshot.lastUpdateId + 1 && diff.finalUpdateId >= snapshot.lastUpdateId + 1;
}
