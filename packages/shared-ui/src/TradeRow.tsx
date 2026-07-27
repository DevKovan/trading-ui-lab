import { memo, useEffect, useState } from "react";
import { formatTradeTime } from "./formatTradeTime";

export interface TradeRowProps {
  price: number;
  size: number;
  side: "buy" | "sell";
  time: number;
}

const FLASH_DURATION_MS = 500;

/**
 * One row in the trade tape. Unlike PriceLevelRow (same DOM row reused
 * across different price levels as the book reorders, so it flashes on a
 * *value* change), each trade is immutable and rendered with
 * `key={tradeId}` — a row only ever mounts once, for exactly the trade it
 * will always show. So "flash on update" here is simply "flash on mount":
 * every row starts flashed and settles after one timeout, no prev-value
 * comparison needed. The same stable key is what makes the slide-in below
 * correct too: it only ever plays once, on the one mount a given trade
 * ever gets, never replayed for a row that's just shifted position.
 *
 * Primitive-only props for the same reason as PriceLevelRow: cheap
 * React.memo comparison, no object identity churn from the trade tape's
 * per-frame array rebuild.
 */
function TradeRowImpl({ price, size, side, time }: TradeRowProps) {
  const [flash, setFlash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setFlash(false), FLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="row"
      aria-label={`${side === "buy" ? "Buy" : "Sell"} ${price.toFixed(2)}, size ${size.toFixed(4)}, at ${formatTradeTime(time)}`}
      className="grid grid-cols-3 gap-2 px-2 py-0.5 font-mono text-sm tabular-nums animate-in slide-in-from-top-1 duration-150"
    >
      <span role="cell" className={`flex items-center gap-1 ${side === "buy" ? "text-bid" : "text-ask"}`}>
        {/* Non-color cue for the buy/sell signal (WCAG 1.4.1) — color
           alone (text-bid/text-ask) isn't a reliable signal for colorblind
           users. aria-hidden since the row's own aria-label already
           states "Buy"/"Sell" in words. */}
        <span aria-hidden className="text-[0.65em] leading-none">
          {side === "buy" ? "▲" : "▼"}
        </span>
        <span>{price.toFixed(2)}</span>
      </span>
      {/* Flash tint lives on the size cell only, same as PriceLevelRow —
         tinting the price cell too would put text-bid/text-ask text on a
         same-hue background, compounding into a contrast failure instead
         of two separately-fine colors. */}
      <span
        role="cell"
        data-flash={flash ? side : undefined}
        className={`text-right transition-colors duration-500 ${
          flash ? (side === "buy" ? "bg-bid/10 text-bid" : "bg-ask/10 text-ask") : "text-muted-foreground"
        }`}
      >
        {size.toFixed(4)}
      </span>
      <span role="cell" className="text-right text-xs text-muted-foreground">
        {formatTradeTime(time)}
      </span>
    </div>
  );
}

export const TradeRow = memo(TradeRowImpl);
