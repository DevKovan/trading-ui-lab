export interface Candle {
  /** UTC seconds — the unit lightweight-charts' time scale expects. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

// See binanceDepthFeed.ts for why this uses the .vision mirror rather than
// api.binance.com/stream.binance.com directly (US-hosted CI geoblock).
const BINANCE_REST_BASE = "https://data-api.binance.vision/api/v3/klines";
const BINANCE_WS_BASE = "wss://data-stream.binance.vision/ws";

type BinanceRestKline = [number, string, string, string, string, string, ...unknown[]];

export function parseBinanceRestKline(raw: BinanceRestKline): Candle {
  const [openTime, open, high, low, close] = raw;
  return {
    time: Math.floor(openTime / 1000),
    open: Number(open),
    high: Number(high),
    low: Number(low),
    close: Number(close),
  };
}

export function getKlineWsUrl(symbol: string, interval: string): string {
  return `${BINANCE_WS_BASE}/${symbol.toLowerCase()}@kline_${interval}`;
}

export interface FetchKlinesOptions {
  limit?: number;
  /** Fetch candles strictly before this UTC-seconds time — pagination for scroll-back. */
  endTime?: number;
}

export async function fetchKlines(symbol: string, interval: string, options: FetchKlinesOptions = {}): Promise<Candle[]> {
  const { limit = 200, endTime } = options;
  const params = new URLSearchParams({ symbol: symbol.toUpperCase(), interval, limit: String(limit) });
  if (endTime !== undefined) {
    // Binance's endTime is inclusive and in milliseconds; subtract 1ms so
    // paging backward from the earliest loaded candle's time never
    // re-fetches that same candle.
    params.set("endTime", String(endTime * 1000 - 1));
  }
  const response = await fetch(`${BINANCE_REST_BASE}?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Binance klines request failed with status ${response.status}`);
  }
  const payload = (await response.json()) as BinanceRestKline[];
  return payload.map(parseBinanceRestKline);
}

/** Shape of a `<symbol>@kline_<interval>` WS message per Binance's spot WS API. */
interface BinanceKlineWsMessage {
  e: "kline";
  k: {
    t: number;
    o: string;
    h: string;
    l: string;
    c: string;
    x: boolean;
  };
}

export interface KlineUpdate {
  candle: Candle;
  /** Whether this candle's interval has closed — Binance sets `x: true` on the final tick. */
  isFinal: boolean;
}

export function parseBinanceKlineMessage(raw: string): KlineUpdate {
  const payload = JSON.parse(raw) as BinanceKlineWsMessage;
  const { k } = payload;
  return {
    candle: {
      time: Math.floor(k.t / 1000),
      open: Number(k.o),
      high: Number(k.h),
      low: Number(k.l),
      close: Number(k.c),
    },
    isFinal: k.x,
  };
}
