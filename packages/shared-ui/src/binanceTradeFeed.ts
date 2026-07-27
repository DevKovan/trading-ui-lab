import type { StreamManagerConfig, Trade } from "@trading-ui-lab/ws-resilient-socket";

// See binanceDepthFeed.ts for why this uses the .vision mirror rather than
// stream.binance.com directly (US-hosted CI geoblock).
const BINANCE_WS_BASE = "wss://data-stream.binance.vision/ws";

/** Shape of a `<symbol>@trade` message per Binance's spot WS API. */
interface BinanceTradeMessage {
  e: "trade";
  t: number;
  p: string;
  q: string;
  T: number;
  /** Is the buyer the market maker? If true, the taker sold — a "sell". */
  m: boolean;
}

export function parseBinanceTradeMessage(raw: string): Trade {
  const payload = JSON.parse(raw) as BinanceTradeMessage;
  return {
    id: payload.t,
    price: Number(payload.p),
    size: Number(payload.q),
    side: payload.m ? "sell" : "buy",
    timestamp: payload.T,
  };
}

/**
 * Builds a StreamManagerConfig for a live Binance spot trade stream —
 * `wss://.../<symbol>@trade`. Unlike the depth feed, there's no REST
 * snapshot to fetch first: a trade tape has nothing to resync against, it
 * just starts empty and fills in as trades arrive.
 */
export function createBinanceTradeConfig(symbol: string): StreamManagerConfig<Trade> {
  return {
    wsUrl: `${BINANCE_WS_BASE}/${symbol.toLowerCase()}@trade`,
    parseMessage: parseBinanceTradeMessage,
    maxItems: 100,
  };
}
