export interface SymbolInfo {
  symbol: string;
  base: string;
  quote: string;
  label: string;
}

/**
 * Just BTC/USDT for now — the search UI and everything downstream of it
 * is built against this list, not a hardcoded single pair, so adding a
 * second entry here is the entire cost of supporting a new market.
 */
export const AVAILABLE_SYMBOLS: SymbolInfo[] = [{ symbol: "BTCUSDT", base: "BTC", quote: "USDT", label: "BTC/USDT" }];

export const DEFAULT_SYMBOL = AVAILABLE_SYMBOLS[0]!;
