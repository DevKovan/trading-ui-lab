import type { TickerUpdate } from "@trading-ui-lab/shared-ui";
import type { SymbolTicker } from "./symbolEquality";

/**
 * Merges a batch of targeted `@ticker` updates into the previous symbol
 * map, identity-preserving for any entry that didn't actually change — the
 * per-symbol counterpart to multi-symbol-virtualized's
 * `applyTickerUpdates`. Unlike that function, this one never grows the id
 * list: the full symbol universe is seeded once from the REST snapshot
 * (see symbolUniverse.ts / store.ts's `loadUniverse`), and every update
 * here targets a symbol already known, since only currently-subscribed
 * (visible) symbols ever produce a message in the first place.
 */
export function applyWindowedTickerUpdates(
  prevSymbols: Record<string, SymbolTicker>,
  updates: TickerUpdate[],
): Record<string, SymbolTicker> {
  if (updates.length === 0) {
    return prevSymbols;
  }

  let symbols = prevSymbols;
  for (const update of updates) {
    const existing = prevSymbols[update.symbol];
    if (existing && existing.price === update.price && existing.changePercent === update.changePercent) {
      continue;
    }
    if (symbols === prevSymbols) {
      symbols = { ...prevSymbols };
    }
    symbols[update.symbol] = { price: update.price, changePercent: update.changePercent };
  }
  return symbols;
}
