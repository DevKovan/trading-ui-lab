/**
 * Unlike a single order book (one fixed decimal precision for the whole
 * page), a genuinely unbounded symbol list spans wildly different price
 * scales at once — BTC in the tens of thousands next to a sub-cent
 * altcoin, in the same column. A single fixed `toFixed(2)` would print
 * "0.00" for anything under a cent; this picks precision by magnitude so
 * every row stays legible.
 */
export function formatSymbolPrice(price: number): string {
  if (price === 0) {
    return "0.00";
  }
  const abs = Math.abs(price);
  if (abs >= 1) {
    return price.toFixed(2);
  }
  if (abs >= 0.01) {
    return price.toFixed(4);
  }
  return price.toFixed(8);
}
