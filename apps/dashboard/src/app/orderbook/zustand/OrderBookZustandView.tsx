"use client";

import {
  AVAILABLE_SYMBOLS,
  ConnectionStatusBadge,
  createBinanceDepthConfig,
  DEFAULT_INTERVAL,
  DEFAULT_SYMBOL,
  OrderBookRow,
  useOrderBookFeed,
  useOrderBookStore,
  type SymbolInfo,
} from "@trading-ui-lab/orderbook-zustand";
import { useEffect, useMemo, useState } from "react";
import { ChartTypeToggle } from "@/components/chart-type-toggle";
import { IntervalSelector } from "@/components/interval-selector";
import { OhlcChart, type ChartType } from "@/components/ohlc-chart";
import { SymbolSearch } from "@/components/symbol-search";

// Order book depth is naturally bounded — the full diff stream can carry
// far more than this, but only the top of the book is ever shown, the same
// bounded-window idea as the trade tape's slice(-100). No virtualization:
// see the package README for why that'd be overhead with nothing to gain
// at this row count.
const VISIBLE_ROWS = 20;

const rowIndices = Array.from({ length: VISIBLE_ROWS }, (_, i) => i);

function BookColumn({ side }: { side: "bid" | "ask" }) {
  return (
    <section aria-label={side === "bid" ? "Bids" : "Asks"} role="table" className="min-w-0">
      <h2 className="px-2 pb-1 text-sm font-medium text-muted-foreground">{side === "bid" ? "Bids" : "Asks"}</h2>
      <div role="rowgroup">
        {rowIndices.map((index) => (
          <OrderBookRow key={index} index={index} side={side} />
        ))}
      </div>
    </section>
  );
}

/**
 * Keyed by symbol from the parent so switching pairs remounts this
 * entirely — useOrderBookFeed captures its config once on mount (see its
 * own doc comment), it isn't meant to react to a changed symbol in place.
 * The store itself is a module-level singleton, so it's reset on mount
 * too; otherwise the previous symbol's stale levels would render for a
 * moment under the new symbol's label before real data arrives.
 */
function OrderBookLive({ symbol }: { symbol: SymbolInfo }) {
  const config = useMemo(() => createBinanceDepthConfig(symbol.symbol), [symbol.symbol]);

  useEffect(() => {
    useOrderBookStore.setState({ connectionState: "disconnected", bids: [], asks: [] });
  }, [symbol.symbol]);

  useOrderBookFeed(config);
  const connectionState = useOrderBookStore((s) => s.connectionState);
  const hasData = useOrderBookStore((s) => s.bids.length > 0 || s.asks.length > 0);

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">Order book</h2>
        <div aria-live="polite">
          <ConnectionStatusBadge state={connectionState} />
        </div>
      </div>

      {!hasData ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Connecting to the live order book…</p>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <BookColumn side="bid" />
          <BookColumn side="ask" />
        </div>
      )}
    </div>
  );
}

export function OrderBookZustandView() {
  const [symbol, setSymbol] = useState<SymbolInfo>(DEFAULT_SYMBOL);
  const [interval, setChartInterval] = useState(DEFAULT_INTERVAL);
  const [chartType, setChartType] = useState<ChartType>("candles");

  return (
    <main className="container flex flex-col gap-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{symbol.label} — Zustand + selectors</h1>
        <SymbolSearch value={symbol} onSelect={setSymbol} />
      </div>

      {/* items-stretch (grid's default) sizes both panels to the taller
         one's natural height — the order book, since its row count is
         fixed. The chart panel's flex-col + h-full below is what makes
         the chart itself actually fill that stretched height rather than
         leaving a gap under a fixed-size chart. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col">
          <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">{symbol.label}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <IntervalSelector value={interval} onChange={setChartInterval} />
              <ChartTypeToggle value={chartType} onChange={setChartType} />
            </div>
          </div>
          <div className="min-h-0 flex-1">
            {/* Changing symbol/interval remounts the chart (new WS
               subscription + fresh history); toggling chart type is just
               a display transform on already-loaded data and doesn't. */}
            <OhlcChart key={`${symbol.symbol}-${interval}`} symbol={symbol.symbol} interval={interval} chartType={chartType} />
          </div>
        </div>
        <OrderBookLive key={symbol.symbol} symbol={symbol} />
      </div>

      {AVAILABLE_SYMBOLS.length === 1 ? (
        <p className="text-xs text-muted-foreground">More pairs coming soon — search currently covers {symbol.label}.</p>
      ) : null}
    </main>
  );
}
