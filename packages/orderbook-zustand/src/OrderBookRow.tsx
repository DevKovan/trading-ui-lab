import { PriceLevelRow, PriceLevelRowSkeleton, recordRender } from "@trading-ui-lab/shared-ui";
import { levelEqual } from "./levelEquality";
import { useOrderBookStore } from "./store";

export interface OrderBookRowProps {
  index: number;
  side: "bid" | "ask";
}

/**
 * Subscribes to exactly one level, by index, on one side of the book. The
 * custom equality function means this component only re-renders when the
 * level at *its* index actually changes — a diff landing on a different
 * index doesn't touch it, even though `bids`/`asks` are new array
 * references on every update.
 *
 * Renders a skeleton rather than nothing while this index's level hasn't
 * arrived yet — every row occupies its final height from the first
 * render, so the book's total height (and everything height-matched to
 * it) is correct immediately instead of growing row-by-row as data
 * trickles in.
 */
export function OrderBookRow({ index, side }: OrderBookRowProps) {
  const level = useOrderBookStore((s) => (side === "bid" ? s.bids[index] : s.asks[index]), levelEqual);
  recordRender();

  if (!level) {
    return <PriceLevelRowSkeleton />;
  }

  return <PriceLevelRow price={level.price} size={level.size} side={side} />;
}
