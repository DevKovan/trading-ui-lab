import { useOrderBookStore } from "./store";
import { levelEqual } from "./levelEquality";
import { PriceLevelRow } from "./PriceLevelRow";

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
 */
export function OrderBookRow({ index, side }: OrderBookRowProps) {
  const level = useOrderBookStore((s) => (side === "bid" ? s.bids[index] : s.asks[index]), levelEqual);

  if (!level) {
    return null;
  }

  return <PriceLevelRow price={level.price} size={level.size} side={side} />;
}
