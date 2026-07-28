export interface SymbolTicker {
  price: number;
  changePercent: number;
}

/**
 * Equality for a single selected symbol's ticker, same rationale as
 * multi-symbol-virtualized's symbolEqual: `applyWindowedTickerUpdates`
 * already keeps an untouched symbol's object referentially stable, so
 * `a === b` covers the common case cheaply — this exists for the
 * not-yet-loaded edge (`undefined`, before the REST universe snapshot has
 * resolved) and as the seam a selector reshaping the object would need.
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
