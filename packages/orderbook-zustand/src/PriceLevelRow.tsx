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
 */
function PriceLevelRowImpl({ price, size, side }: PriceLevelRowProps) {
  return (
    <div className={`price-level-row price-level-row--${side}`} data-price={price}>
      <span className="price-level-row__price">{price.toFixed(2)}</span>
      <span className="price-level-row__size">{size.toFixed(4)}</span>
    </div>
  );
}

export const PriceLevelRow = memo(PriceLevelRowImpl);
