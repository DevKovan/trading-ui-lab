import { memo } from "react";
import { formatSymbolPrice } from "./formatSymbolPrice";

export interface SymbolTickerRowProps {
  symbol: string;
  price: number;
  changePercent: number;
}

/**
 * Primitive-only props, same rationale as PriceLevelRow: React.memo's
 * default comparison is a handful of Object.is checks on numbers/a
 * string, no object identity to worry about — the selector one level up
 * (SymbolRow, in the variant package) is what decides whether this
 * component even gets asked to render again.
 */
function SymbolTickerRowImpl({ symbol, price, changePercent }: SymbolTickerRowProps) {
  const isUp = changePercent > 0;
  const isDown = changePercent < 0;
  const sign = isUp ? "+" : "";

  return (
    <div role="row" className="grid grid-cols-3 items-center gap-4 px-2 py-1.5 font-mono text-sm tabular-nums">
      <span role="cell" className="truncate text-foreground">
        {symbol}
      </span>
      <span role="cell" className="text-right text-muted-foreground">
        {formatSymbolPrice(price)}
      </span>
      <span role="cell" className={`text-right ${isUp ? "text-bid" : isDown ? "text-ask" : "text-muted-foreground"}`}>
        {sign}
        {changePercent.toFixed(2)}%
      </span>
    </div>
  );
}

export const SymbolTickerRow = memo(SymbolTickerRowImpl);
