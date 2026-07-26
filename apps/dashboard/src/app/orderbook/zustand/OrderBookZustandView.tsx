"use client";

import { createBinanceDepthConfig, OrderBookRow, useOrderBookFeed, useOrderBookStore } from "@trading-ui-lab/orderbook-zustand";
import { useMemo } from "react";

const SYMBOL = "BTCUSDT";

// Order book depth is naturally bounded — the full diff stream can carry
// far more than this, but only the top of the book is ever shown, the same
// bounded-window idea as the trade tape's slice(-100). No virtualization:
// see the package README for why that'd be overhead with nothing to gain
// at this row count.
const VISIBLE_ROWS = 20;

const rowIndices = Array.from({ length: VISIBLE_ROWS }, (_, i) => i);

export function OrderBookZustandView() {
  const config = useMemo(() => createBinanceDepthConfig(SYMBOL), []);
  useOrderBookFeed(config);
  const connectionState = useOrderBookStore((s) => s.connectionState);

  return (
    <main>
      <h1>{SYMBOL} order book — Zustand + selectors</h1>
      <p>connection: {connectionState}</p>
      <div style={{ display: "flex", gap: "2rem" }}>
        <section>
          <h2>Bids</h2>
          {rowIndices.map((index) => (
            <OrderBookRow key={index} index={index} side="bid" />
          ))}
        </section>
        <section>
          <h2>Asks</h2>
          {rowIndices.map((index) => (
            <OrderBookRow key={index} index={index} side="ask" />
          ))}
        </section>
      </div>
    </main>
  );
}
