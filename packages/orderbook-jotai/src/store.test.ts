import { getDefaultStore } from "jotai";
import { beforeEach, describe, expect, it } from "vitest";
import { applyBookAtom, askLevelAtomFamily, bidLevelAtomFamily, bookOrderAtom, connectionStateAtom, resetBookAtom } from "./store";

const store = getDefaultStore();

describe("applyBookAtom", () => {
  beforeEach(() => {
    store.set(resetBookAtom);
  });

  it("stores the connection state and the sorted price order applied to it", () => {
    store.set(applyBookAtom, "live", [{ price: 100, size: 1 }], [{ price: 101, size: 1 }]);

    expect(store.get(connectionStateAtom)).toBe("live");
    expect(store.get(bookOrderAtom)).toEqual({ bids: [100], asks: [101] });
    expect(store.get(bidLevelAtomFamily(100))).toEqual({ price: 100, size: 1 });
    expect(store.get(askLevelAtomFamily(101))).toEqual({ price: 101, size: 1 });
  });

  it("doesn't write to a price level's atom when its size hasn't changed", () => {
    store.set(applyBookAtom, "live", [{ price: 100, size: 1 }], []);
    const firstLevel = store.get(bidLevelAtomFamily(100));

    store.set(applyBookAtom, "live", [{ price: 100, size: 1 }], []);
    const secondLevel = store.get(bidLevelAtomFamily(100));

    expect(secondLevel).toBe(firstLevel);
  });

  it("keeps the previous order array reference when the price order hasn't changed", () => {
    store.set(
      applyBookAtom,
      "live",
      [
        { price: 102, size: 1 },
        { price: 101, size: 1 },
      ],
      [],
    );
    const firstOrder = store.get(bookOrderAtom);

    store.set(
      applyBookAtom,
      "live",
      [
        { price: 102, size: 1 },
        { price: 101, size: 9 },
      ],
      [],
    );
    const secondOrder = store.get(bookOrderAtom);

    expect(secondOrder).toBe(firstOrder);
    expect(store.get(bidLevelAtomFamily(101))).toEqual({ price: 101, size: 9 });
  });

  it("frees a price's atom instance once it leaves the book", () => {
    store.set(applyBookAtom, "live", [{ price: 100, size: 1 }], []);
    const atomBeforeRemoval = bidLevelAtomFamily(100);

    store.set(applyBookAtom, "live", [], []);
    const atomAfterRemoval = bidLevelAtomFamily(100);

    // A different atom instance means the family actually dropped the old
    // one from its cache (rather than leaving a stale atom subscribed to
    // nothing forever) — without the explicit .remove() call in
    // applySide, this would be the same instance holding onto its last
    // known size instead.
    expect(atomAfterRemoval).not.toBe(atomBeforeRemoval);
    expect(store.get(atomAfterRemoval)).toEqual({ price: 100, size: 0 });
  });
});
