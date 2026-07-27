export interface SymbolTicker {
  price: number;
  changePercent: number;
}

/**
 * Equality for a single selected symbol's ticker. `applyTickerUpdates`
 * already keeps an untouched symbol's object referentially stable, so
 * `a === b` covers the common case cheaply — this exists for the
 * symbol-not-yet-arrived edge (`undefined`) and as the seam a selector
 * reshaping the object would need to compare through instead of by
 * reference, same rationale as orderbook-zustand's levelEqual.
 */
export function symbolEqual(a: SymbolTicker | undefined, b: SymbolTicker | undefined): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b) {
    return false;
  }
  return a.price === b.price && a.changePercent === b.changePercent;
}
