const BINANCE_REST_BASE = "https://data-api.binance.vision/api/v3";

export interface SymbolUniverseEntry {
  symbol: string;
  price: number;
  changePercent: number;
}

/** One entry of Binance's `/ticker/24hr` response (called with no `symbol` param, it returns every symbol). */
interface Binance24hrTickerEntry {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
}

/**
 * The full scroll universe needs to exist up front — the whole list has to
 * render (with real, if momentarily stale, prices) before any one symbol
 * has a live subscription. `/ticker/24hr` with no `symbol` query param
 * returns last price + 24h change for every symbol in one REST call, the
 * same snapshot endpoint variant A's README points at as "the ticker
 * snapshot REST endpoint" it deliberately doesn't need (that variant grows
 * its list purely from the `!miniTicker@arr` firehose instead). This
 * variant has no firehose to grow from — only the symbols currently
 * subscribed ever produce a message — so it fetches the snapshot once,
 * seeds every row's initial price, and lets the windowed subscriptions take
 * over from there for whichever symbols are actually visible.
 */
export function parseSymbolUniverseResponse(payload: Binance24hrTickerEntry[]): SymbolUniverseEntry[] {
  return payload
    .map((entry) => ({
      symbol: entry.symbol,
      price: Number(entry.lastPrice),
      changePercent: Number(entry.priceChangePercent),
    }))
    .sort((a, b) => a.symbol.localeCompare(b.symbol));
}

export interface SymbolUniverseOverrides {
  restBase: string;
}

export async function fetchSymbolUniverse(overrides?: SymbolUniverseOverrides): Promise<SymbolUniverseEntry[]> {
  const restBase = overrides?.restBase ?? BINANCE_REST_BASE;
  const response = await fetch(`${restBase}/ticker/24hr`);
  if (!response.ok) {
    throw new Error(`Binance ticker snapshot request failed with status ${response.status}`);
  }
  const payload = (await response.json()) as Binance24hrTickerEntry[];
  return parseSymbolUniverseResponse(payload);
}
