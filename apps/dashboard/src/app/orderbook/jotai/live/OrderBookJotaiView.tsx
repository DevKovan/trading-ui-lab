"use client";

import { connectionStateAtom, OrderBookRow, resetBookAtom, useOrderBookFeed } from "@trading-ui-lab/orderbook-jotai";
import {
  ConnectionStatusBadge,
  createBinanceDepthConfig,
  createBinanceTradeConfig,
  DEFAULT_INTERVAL,
  DEFAULT_SYMBOL,
  getBenchmarkFeedOverrides,
  LivePriceTicker,
  PerfOverlay,
  TokenPair,
  TradeTape,
  useTradeTapeStore,
  type SymbolInfo,
} from "@trading-ui-lab/shared-ui";
import { getDefaultStore, useAtomValue } from "jotai";
import { useCallback, useEffect, useMemo, useRef, useState, type Ref } from "react";
import { ChartTypeToggle } from "@/components/chart-type-toggle";
import { IntervalSelector } from "@/components/interval-selector";
import { OhlcChart, type ChartType } from "@/components/ohlc-chart";
import { SymbolSearch } from "@/components/symbol-search";

// Order book depth is naturally bounded — same bounded-window rationale as
// the Zustand variant's own VISIBLE_ROWS; see that package's README for why
// virtualization isn't used at this row count.
const VISIBLE_ROWS = 20;

const rowIndices = Array.from({ length: VISIBLE_ROWS }, (_, i) => i);

const jotaiStore = getDefaultStore();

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
 * entirely — useOrderBookFeed captures its config once on mount, it isn't
 * meant to react to a changed symbol in place. The atoms live in the
 * default Jotai store (a module-level singleton, same as the Zustand
 * variant's store), so they're reset on mount too via resetBookAtom —
 * otherwise the previous symbol's stale levels (and price atoms) would
 * render for a moment under the new symbol's label before real data
 * arrives.
 */
function OrderBookLive({ symbol, contentRef }: { symbol: SymbolInfo; contentRef: Ref<HTMLDivElement> }) {
  // Same ?bench=1 opt-in as the Zustand variant's OrderBookLive — see its
  // doc comment. Undefined (real Binance) unless the page was loaded with
  // that query param.
  const feedOverrides = useMemo(() => getBenchmarkFeedOverrides(), []);
  const config = useMemo(
    () => createBinanceDepthConfig(symbol.symbol, feedOverrides),
    [symbol.symbol, feedOverrides],
  );

  useEffect(() => {
    jotaiStore.set(resetBookAtom);
  }, [symbol.symbol]);

  useOrderBookFeed(config);
  const connectionState = useAtomValue(connectionStateAtom);

  return (
    <div className="min-w-0">
      {/* contentRef sits one level inside the actual grid item (the div
         above): a grid item gets stretched to the row's height by
         `align-items: stretch`, but this inner div is a plain block, not
         itself a grid item, so it keeps its own natural content height
         regardless of how tall its stretched parent is measured elsewhere
         — which is exactly what the trade tape's height-match needs to
         read, not the (circularly-inflatable) stretched box. */}
      <div ref={contentRef}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">Order book</h2>
          <div aria-live="polite">
            <ConnectionStatusBadge state={connectionState} />
          </div>
        </div>

        {/* Always rendered, not gated on data having arrived — each
           OrderBookRow shows its own skeleton until its level exists, so
           the book is 20 rows tall (real or skeleton) from the very first
           paint instead of jumping from a one-line placeholder to a full
           grid once the first snapshot lands. */}
        <div className="grid grid-cols-2 gap-4">
          <BookColumn side="bid" />
          <BookColumn side="ask" />
        </div>
      </div>
    </div>
  );
}

/**
 * Same remount-on-symbol rationale as OrderBookLive, including resetting
 * the module-level trade tape store on symbol change so the previous
 * pair's trades (and the header's LivePriceTicker, which reads the same
 * store) don't render stale under the new symbol's label for a moment.
 * The trade tape is shared as-is across every order book variant — it
 * isn't part of the state-management comparison this page exists to make.
 */
function TradeTapeLive({ symbol, maxHeightPx }: { symbol: SymbolInfo; maxHeightPx: number | undefined }) {
  const config = useMemo(() => createBinanceTradeConfig(symbol.symbol), [symbol.symbol]);

  useEffect(() => {
    useTradeTapeStore.setState({ connectionState: "disconnected", trades: [] });
  }, [symbol.symbol]);

  return <TradeTape config={config} maxHeightPx={maxHeightPx} />;
}

export function OrderBookJotaiView() {
  const [symbol, setSymbol] = useState<SymbolInfo>(DEFAULT_SYMBOL);
  const [interval, setChartInterval] = useState(DEFAULT_INTERVAL);
  const [chartType, setChartType] = useState<ChartType>("candles");

  // Measured (not assumed) height of the order book panel, so the trade
  // tape's scroll cap actually matches it instead of guessing a pixel
  // value — see TradeTape's own doc comment for why CSS-only grid stretch
  // doesn't work here (100 real rows have real max-content height, unlike
  // the chart's near-zero-intrinsic-size canvas).
  //
  // A callback ref rather than useRef+useEffect: OrderBookLive remounts on
  // symbol change (its key includes symbol.symbol), which swaps in a
  // brand new DOM node. A one-time effect would still be observing the
  // old, by-then-detached node; a callback ref re-fires (dis)connecting
  // the observer every time the underlying node actually changes.
  const orderBookObserverRef = useRef<ResizeObserver | null>(null);
  const [orderBookHeight, setOrderBookHeight] = useState<number | undefined>(undefined);
  const orderBookRef = useCallback((el: HTMLDivElement | null) => {
    orderBookObserverRef.current?.disconnect();
    orderBookObserverRef.current = null;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setOrderBookHeight(entry.contentRect.height);
      }
    });
    observer.observe(el);
    orderBookObserverRef.current = observer;
  }, []);

  return (
    <main className="container flex flex-col gap-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TokenPair base={symbol.base} quote={symbol.quote} size={32} />
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-semibold tracking-tight">{symbol.label}</h1>
            <LivePriceTicker />
          </div>
        </div>
        <SymbolSearch value={symbol} onSelect={setSymbol} />
      </div>

      {/* items-stretch (grid's default) sizes the chart/order-book row to
         the order book's natural height (fixed row count). The chart
         panel's flex-col + h-full below fills that stretched height the
         same way. The trade tape is different: its own content (~100 rows)
         has real height of its own, so instead of relying on grid stretch
         (which would let it grow the row instead of being clipped — see
         TradeTape's doc comment) its scroll cap is the order book's height,
         measured via ResizeObserver above and passed down as maxHeightPx. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr_1fr]">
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
        <OrderBookLive key={`orderbook-${symbol.symbol}`} symbol={symbol} contentRef={orderBookRef} />
        <TradeTapeLive key={`tradetape-${symbol.symbol}`} symbol={symbol} maxHeightPx={orderBookHeight} />
      </div>
      <PerfOverlay />
    </main>
  );
}
