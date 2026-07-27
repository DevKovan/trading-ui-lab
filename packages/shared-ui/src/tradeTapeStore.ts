import type { ConnectionState, Trade } from "@trading-ui-lab/ws-resilient-socket";
import { create } from "zustand";

export interface TradeTapeState {
  connectionState: ConnectionState;
  /** Newest-first, bounded to the stream manager's maxItems (100). */
  trades: Trade[];
  applyTrades: (connectionState: ConnectionState, trades: Trade[]) => void;
}

/**
 * Unlike the order book store, there's no per-index reconciliation here:
 * trades are immutable once they arrive, so there's no "same slot, new
 * value" case to preserve identity through — the stream manager's own
 * `items` array (already newest-first, already bounded) is used as-is.
 */
export const useTradeTapeStore = create<TradeTapeState>((set) => ({
  connectionState: "disconnected",
  trades: [],
  applyTrades(connectionState, trades) {
    set({ connectionState, trades });
  },
}));
