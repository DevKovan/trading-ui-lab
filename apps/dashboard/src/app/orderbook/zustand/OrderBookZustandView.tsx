"use client";

import { createBinanceDepthConfig, OrderBookRow, useOrderBookFeed, useOrderBookStore } from "@trading-ui-lab/orderbook-zustand";
import { useMemo } from "react";
import { cn } from "@/lib/utils";

const SYMBOL = "BTCUSDT";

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

export function OrderBookZustandView() {
  const config = useMemo(() => createBinanceDepthConfig(SYMBOL), []);
  useOrderBookFeed(config);
  const connectionState = useOrderBookStore((s) => s.connectionState);
  const hasData = useOrderBookStore((s) => s.bids.length > 0 || s.asks.length > 0);

  return (
    <main className="container flex flex-col gap-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">{SYMBOL} order book — Zustand + selectors</h1>
        <p aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground">
          <span
            aria-hidden
            className={cn(
              "h-2 w-2 rounded-full",
              connectionState === "live" && "bg-bid",
              connectionState === "stale" && "bg-warning",
              (connectionState === "disconnected" || connectionState === "reconnecting") && "bg-ask",
              (connectionState === "connecting" || connectionState === "syncing") && "bg-muted-foreground",
            )}
          />
          {connectionState}
        </p>
      </div>

      {!hasData ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Connecting to the live order book…</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <BookColumn side="bid" />
          <BookColumn side="ask" />
        </div>
      )}
    </main>
  );
}
