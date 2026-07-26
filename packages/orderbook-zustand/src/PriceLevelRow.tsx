import { memo } from "react";

export interface PriceLevelRowProps {
  price: number;
  size: number;
  side: "bid" | "ask";
}

/**
 * Primitive-only props keep React.memo's comparison a handful of Object.is
 * checks on numbers/strings — no object identity churn to worry about, no
 * custom comparator needed here (that's handled one level up, where the
 * store selector picks the level out).
 *
 * Price color comes from the `text-bid`/`text-ask` semantic tokens, never
 * a literal green/red — every theme preset defines those tokens, so this
 * component doesn't need to know or care which preset is active.
 */
function PriceLevelRowImpl({ price, size, side }: PriceLevelRowProps) {
  return (
    <div
      role="row"
      data-price={price}
      className="grid grid-cols-2 gap-4 px-2 py-0.5 font-mono text-sm tabular-nums"
    >
      <span role="cell" className={side === "bid" ? "text-bid" : "text-ask"}>
        {price.toFixed(2)}
      </span>
      <span role="cell" className="text-right text-muted-foreground">
        {size.toFixed(4)}
      </span>
    </div>
  );
}

export const PriceLevelRow = memo(PriceLevelRowImpl);
