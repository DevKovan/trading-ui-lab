import type { ConnectionState } from "@trading-ui-lab/ws-resilient-socket";
import type { TickerUpdate } from "@trading-ui-lab/shared-ui";
import { createWithEqualityFn } from "zustand/traditional";
import { applyTickerUpdates } from "./reconcileSymbols";
import type { SymbolTicker } from "./symbolEquality";

export interface MultiSymbolState {
  connectionState: ConnectionState;
  /** Ordered, deduped symbol ids — the identity list a row index maps to. */
  symbolIds: string[];
  /** Keyed by symbol. Rows subscribe to one entry each; the list container never reads this. */
  symbols: Record<string, SymbolTicker>;
  applyTickers: (connectionState: ConnectionState, updates: TickerUpdate[]) => void;
}

/**
 * A module-level singleton, same as useOrderBookStore — the whole point
 * being demonstrated here is that a WS message rate in the hundreds of
 * symbols/sec only ever triggers a re-render in the row(s) whose own
 * symbol actually changed, see reconcileSymbols.ts for how that identity
 * preservation works.
 */
export const useMultiSymbolStore = createWithEqualityFn<MultiSymbolState>((set, get) => ({
  connectionState: "disconnected",
  symbolIds: [],
  symbols: {},
  applyTickers(connectionState, updates) {
    const prev = get();
    const { symbols, symbolIds } = applyTickerUpdates(prev.symbols, prev.symbolIds, updates);
    set({ connectionState, symbols, symbolIds });
  },
}));
