import type { PriceLevel } from "@trading-ui-lab/ws-resilient-socket";

/**
 * Equality for a single selected level. `reconcileLevels` already keeps
 * unchanged levels referentially stable, so `a === b` covers the common
 * case cheaply — this exists for the level-just-appeared/disappeared edge
 * (`undefined`) and as the seam a selector reshaping the object (e.g. to
 * attach `side`) would need to compare through instead of by reference.
 */
export function levelEqual(a: PriceLevel | undefined, b: PriceLevel | undefined): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b) {
    return false;
  }
  return a.price === b.price && a.size === b.size;
}
