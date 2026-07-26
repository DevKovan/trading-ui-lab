import type { PriceLevel } from "@trading-ui-lab/ws-resilient-socket";

/**
 * Rebuilds a sorted level array for a side, reusing the exact object
 * reference from `prev` for any level whose price/size didn't change.
 *
 * This is what lets `useStore(s => s.bids[i])` skip a re-render for row i
 * when only row j changed: the array itself is a new reference every
 * update (levels come and go), but each unchanged element inside it keeps
 * its old identity, so a row's per-index selector returns the same object
 * it returned last time.
 */
export function reconcileLevels(prev: PriceLevel[], next: PriceLevel[]): PriceLevel[] {
  if (prev.length === 0) {
    return next;
  }

  const prevByPrice = new Map<number, PriceLevel>();
  for (const level of prev) {
    prevByPrice.set(level.price, level);
  }

  return next.map((level) => {
    const existing = prevByPrice.get(level.price);
    return existing && existing.size === level.size ? existing : level;
  });
}
