import type { TickerUpdate } from "@trading-ui-lab/shared-ui";
import type { ConnectionState } from "@trading-ui-lab/ws-resilient-socket";
import { createWithEqualityFn } from "zustand/traditional";
import { applyWindowedTickerUpdates } from "./reconcileWindowedTickers";
import type { SymbolUniverseEntry } from "./symbolUniverse";
import type { SymbolTicker } from "./symbolEquality";

export interface WindowedSymbolState {
  connectionState: ConnectionState;
  /** Full scroll universe, seeded once from the REST snapshot — never grows or shrinks after that. */
  symbolIds: string[];
  /** Keyed by symbol. Seeded from the REST snapshot for every symbol; only subscribed (visible) entries update live. */
  symbols: Record<string, SymbolTicker>;
  loadUniverse: (entries: SymbolUniverseEntry[]) => void;
  applyTickers: (connectionState: ConnectionState, updates: TickerUpdate[]) => void;
}

/**
 * A module-level singleton, same shape as multi-symbol-virtualized's store.
 * The list container reads `symbolIds` only (set once by `loadUniverse`,
 * never touched by `applyTickers`); rows read one `symbols[id]` entry each,
 * so a targeted update to a visible symbol only re-renders that row.
 */
export const useWindowedSymbolStore = createWithEqualityFn<WindowedSymbolState>((set, get) => ({
  connectionState: "disconnected",
  symbolIds: [],
  symbols: {},
  loadUniverse(entries) {
    // Merges rather than replaces `symbols` wholesale: the REST snapshot
    // request and the WS connection race each other on mount, so a live
    // ticker update can land before this resolves. Only seeding symbols
    // this store doesn't already have live data for means a slow snapshot
    // response can never stomp a price that's already live.
    const symbolIds = entries.map((entry) => entry.symbol);
    const symbols: Record<string, SymbolTicker> = { ...get().symbols };
    for (const entry of entries) {
      if (!(entry.symbol in symbols)) {
        symbols[entry.symbol] = { price: entry.price, changePercent: entry.changePercent };
      }
    }
    set({ symbolIds, symbols });
  },
  applyTickers(connectionState, updates) {
    const prev = get();
    const symbols = applyWindowedTickerUpdates(prev.symbols, updates);
    set({ connectionState, symbols });
  },
}));
