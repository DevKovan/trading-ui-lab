import { memo, useEffect, useRef, useState } from "react";

export interface PriceLevelRowProps {
  price: number;
  size: number;
  side: "bid" | "ask";
}

const FLASH_DURATION_MS = 500;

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
  const prevRef = useRef({ price, size });
  const [flash, setFlash] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { price, size };

    // Only flash when it's genuinely the same price level updating — the
    // reconciliation one level up preserves object identity by price, but
    // a row's *index* can still show a different price entirely after a
    // diff reorders the book. That's a different level appearing at this
    // rank, not this level's size changing, so it shouldn't flash.
    if (prev.price !== price || prev.size === size) {
      return;
    }

    setFlash(size > prev.size ? "up" : "down");
    const timer = setTimeout(() => setFlash(null), FLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [price, size]);

  return (
    <div
      role="row"
      data-price={price}
      className="grid grid-cols-2 gap-4 px-2 py-0.5 font-mono text-sm tabular-nums"
    >
      <span role="cell" className={side === "bid" ? "text-bid" : "text-ask"}>
        {price.toFixed(2)}
      </span>
      <span
        role="cell"
        data-flash={flash ?? undefined}
        className={`text-right transition-colors duration-500 ${
          flash === "up" ? "bg-bid/10 text-bid" : flash === "down" ? "bg-ask/10 text-ask" : "text-muted-foreground"
        }`}
      >
        {size.toFixed(4)}
      </span>
    </div>
  );
}

export const PriceLevelRow = memo(PriceLevelRowImpl);
