export interface SymbolInfo {
  symbol: string;
  base: string;
  quote: string;
  label: string;
}

/**
 * The search UI and everything downstream of it is built against this
 * list, not a hardcoded single pair, so adding a market is just adding an
 * entry here. Ordered by rough market-cap popularity on Binance spot.
 */
export const AVAILABLE_SYMBOLS: SymbolInfo[] = [
  { symbol: "BTCUSDT", base: "BTC", quote: "USDT", label: "BTC/USDT" },
  { symbol: "ETHUSDT", base: "ETH", quote: "USDT", label: "ETH/USDT" },
  { symbol: "BNBUSDT", base: "BNB", quote: "USDT", label: "BNB/USDT" },
  { symbol: "SOLUSDT", base: "SOL", quote: "USDT", label: "SOL/USDT" },
  { symbol: "XRPUSDT", base: "XRP", quote: "USDT", label: "XRP/USDT" },
];

export const DEFAULT_SYMBOL = AVAILABLE_SYMBOLS[0]!;
