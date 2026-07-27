import type { ConnectionState, PriceLevel } from "@trading-ui-lab/ws-resilient-socket";
import { atom, type Getter, type Setter } from "jotai";
import { atomFamily } from "jotai/utils";

export interface BookOrder {
  bids: number[];
  asks: number[];
}

export const connectionStateAtom = atom<ConnectionState>("disconnected");

/**
 * Just the sorted price list per side — the index -> price mapping a row
 * needs to know which per-price atom to read. Levels themselves live in
 * bidLevelAtomFamily/askLevelAtomFamily below, keyed by price, so a
 * size-only update to one level never has to touch this atom's value.
 */
export const bookOrderAtom = atom<BookOrder>({ bids: [], asks: [] });

/**
 * One atom per price level, per side — the Jotai-idiomatic equivalent of
 * the Zustand variant's per-index array selector + reconcileLevels. A
 * size update to the level at $50000 only notifies whatever's subscribed
 * to bidLevelAtomFamily(50000); every other row's atom is untouched, no
 * reconciliation step needed since the atom for an unchanged price is
 * never written to in the first place (see applySide below).
 *
 * Bid and ask get separate families (rather than one keyed by price)
 * since the two sides' price ranges can touch at the spread; sharing one
 * family would let a bid and an ask at the same price collide.
 */
export const bidLevelAtomFamily = atomFamily((price: number) => atom<PriceLevel>({ price, size: 0 }));
export const askLevelAtomFamily = atomFamily((price: number) => atom<PriceLevel>({ price, size: 0 }));

function pricesEqual(a: number[], b: number[]): boolean {
  if (a === b) {
    return true;
  }
  if (a.length !== b.length) {
    return false;
  }
  return a.every((price, i) => price === b[i]);
}

function applySide(
  get: Getter,
  set: Setter,
  levelAtomFamily: typeof bidLevelAtomFamily,
  prevPrices: number[],
  nextLevels: PriceLevel[],
): number[] {
  const nextPrices = nextLevels.map((level) => level.price);

  for (const level of nextLevels) {
    const levelAtom = levelAtomFamily(level.price);
    if (get(levelAtom).size !== level.size) {
      set(levelAtom, level);
    }
  }

  // Remove atoms for prices that dropped out of the book — atomFamily
  // entries are never garbage collected on their own, so skipping this
  // leaks one atom per price level over a long-running session (a live
  // book churns through many thousands of distinct prices).
  if (prevPrices.length > 0) {
    const nextSet = new Set(nextPrices);
    for (const price of prevPrices) {
      if (!nextSet.has(price)) {
        levelAtomFamily.remove(price);
      }
    }
  }

  return pricesEqual(prevPrices, nextPrices) ? prevPrices : nextPrices;
}

/**
 * Write-only atom mirroring the Zustand store's applyBook action: mutates
 * per-price atoms in place (only when size actually changed) then updates
 * bookOrderAtom with the new ordered price list, reusing the previous
 * array reference when the order didn't change so a row's index selector
 * (see OrderBookRow) doesn't re-fire on an update that only touched a
 * different index.
 */
export const applyBookAtom = atom(
  null,
  (get: Getter, set: Setter, connectionState: ConnectionState, bids: PriceLevel[], asks: PriceLevel[]) => {
    set(connectionStateAtom, connectionState);
    const prevOrder = get(bookOrderAtom);
    const nextBids = applySide(get, set, bidLevelAtomFamily, prevOrder.bids, bids);
    const nextAsks = applySide(get, set, askLevelAtomFamily, prevOrder.asks, asks);
    if (nextBids !== prevOrder.bids || nextAsks !== prevOrder.asks) {
      set(bookOrderAtom, { bids: nextBids, asks: nextAsks });
    }
  },
);

/**
 * Resets the book to empty and clears every atom the current book holds —
 * used on symbol change, the same moment the Zustand variant resets its
 * module-level store, so the previous pair's levels don't render for a
 * moment under the new symbol's label. Without the explicit `.remove()`
 * calls here, every symbol switch during a demo session would leak that
 * symbol's entire set of price atoms.
 */
export const resetBookAtom = atom(null, (get: Getter, set: Setter) => {
  set(connectionStateAtom, "disconnected");
  const prevOrder = get(bookOrderAtom);
  for (const price of prevOrder.bids) {
    bidLevelAtomFamily.remove(price);
  }
  for (const price of prevOrder.asks) {
    askLevelAtomFamily.remove(price);
  }
  set(bookOrderAtom, { bids: [], asks: [] });
});
