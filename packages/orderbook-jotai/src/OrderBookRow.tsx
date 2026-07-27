import { PriceLevelRow, PriceLevelRowSkeleton, recordRender } from "@trading-ui-lab/shared-ui";
import type { PriceLevel } from "@trading-ui-lab/ws-resilient-socket";
import { atom, useAtomValue } from "jotai";
import { atomFamily, selectAtom } from "jotai/utils";
import { askLevelAtomFamily, bidLevelAtomFamily, bookOrderAtom } from "./store";

export interface OrderBookRowProps {
  index: number;
  side: "bid" | "ask";
}

/**
 * Selects just one (side, index) slot's price out of bookOrderAtom, keyed
 * so the same derived atom is reused across renders instead of a fresh
 * one every time. selectAtom's default equality (Object.is) is what makes
 * this only notify subscribers when the specific price at this slot
 * actually changes — bookOrderAtom gets a new array reference on every
 * book update, but a diff landing on a different index leaves this slot's
 * selected price untouched.
 */
const priceAtIndexAtomFamily = atomFamily((key: `${OrderBookRowProps["side"]}:${number}`) => {
  const [side, indexStr] = key.split(":") as [OrderBookRowProps["side"], string];
  const index = Number(indexStr);
  const orderKey = side === "bid" ? "bids" : "asks";
  return selectAtom(bookOrderAtom, (order) => order[orderKey][index]);
});

const EMPTY_LEVEL_ATOM = atom<PriceLevel | undefined>(undefined);

/**
 * Subscribes to exactly one level, by index, on one side of the book —
 * the Jotai counterpart to the Zustand variant's per-index selector. The
 * level itself comes from bidLevelAtomFamily/askLevelAtomFamily (see
 * store.ts), so a size change to level 5 only re-renders whatever's
 * reading bidLevelAtomFamily(level5Price); this component only re-renders
 * beyond that when the price *at this index* changes (a reorder), via the
 * priceAtIndexAtomFamily selector above.
 *
 * Renders a skeleton rather than nothing while this index's level hasn't
 * arrived yet, same rationale as the Zustand variant: every row occupies
 * its final height from the first render.
 */
export function OrderBookRow({ index, side }: OrderBookRowProps) {
  const price = useAtomValue(priceAtIndexAtomFamily(`${side}:${index}`));
  const levelAtomFamily = side === "bid" ? bidLevelAtomFamily : askLevelAtomFamily;
  const level = useAtomValue(price === undefined ? EMPTY_LEVEL_ATOM : levelAtomFamily(price));
  recordRender();

  if (!level) {
    return <PriceLevelRowSkeleton />;
  }

  return <PriceLevelRow price={level.price} size={level.size} side={side} />;
}
