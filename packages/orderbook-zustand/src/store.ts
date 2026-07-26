import type { ConnectionState, PriceLevel } from "@trading-ui-lab/ws-resilient-socket";
import { createWithEqualityFn } from "zustand/traditional";
import { reconcileLevels } from "./reconcile";

export interface OrderBookState {
  connectionState: ConnectionState;
  bids: PriceLevel[];
  asks: PriceLevel[];
  applyBook: (connectionState: ConnectionState, bids: PriceLevel[], asks: PriceLevel[]) => void;
}

/**
 * Keyed-by-price internally is handled by ws-resilient-socket's own book
 * merge (it hands us fully merged, sorted arrays). What this store owns is
 * reconciling those arrays against the previous render so unchanged levels
 * keep stable object identity — see reconcile.ts.
 */
export const useOrderBookStore = createWithEqualityFn<OrderBookState>((set, get) => ({
  connectionState: "disconnected",
  bids: [],
  asks: [],
  applyBook(connectionState, bids, asks) {
    const prev = get();
    set({
      connectionState,
      bids: reconcileLevels(prev.bids, bids),
      asks: reconcileLevels(prev.asks, asks),
    });
  },
}));
