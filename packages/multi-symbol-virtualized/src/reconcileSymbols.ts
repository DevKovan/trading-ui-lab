import type { TickerUpdate } from "@trading-ui-lab/shared-ui";
import type { SymbolTicker } from "./symbolEquality";

export interface SymbolReconcileResult {
  symbols: Record<string, SymbolTicker>;
  symbolIds: string[];
}

/**
 * Merges a batch of ticker updates into the previous symbol map, keyed by
 * symbol. This is what lets `useMultiSymbolStore(s => s.symbols[id])`
 * skip a re-render for every row except the ones whose own ticker
 * actually changed: `symbols` is a new object reference every batch (some
 * entry always changed), but any entry whose price/changePercent didn't
 * move keeps the exact same object reference it had last batch — the
 * per-symbol counterpart to orderbook-zustand's reconcileLevels.
 *
 * `symbolIds` (the ordered id list `SymbolList`'s container reads to
 * drive `FixedSizeList`'s item count) only gets a new array reference
 * when a symbol genuinely appears for the first time; a batch that's
 * pure price/change updates reuses the previous array untouched, so the
 * container — which subscribes to `symbolIds`, never to `symbols` itself
 * — doesn't re-render on every price tick either.
 */
export function applyTickerUpdates(
  prevSymbols: Record<string, SymbolTicker>,
  prevIds: string[],
  updates: TickerUpdate[],
): SymbolReconcileResult {
  if (updates.length === 0) {
    return { symbols: prevSymbols, symbolIds: prevIds };
  }

  let symbols = prevSymbols;
  const newIds: string[] = [];

  for (const update of updates) {
    const existing = prevSymbols[update.symbol];
    if (existing && existing.price === update.price && existing.changePercent === update.changePercent) {
      continue;
    }
    if (symbols === prevSymbols) {
      symbols = { ...prevSymbols };
    }
    symbols[update.symbol] = { price: update.price, changePercent: update.changePercent };
    if (!existing) {
      newIds.push(update.symbol);
    }
  }

  const symbolIds = newIds.length > 0 ? [...prevIds, ...newIds].sort() : prevIds;

  return { symbols, symbolIds };
}
