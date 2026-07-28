import type { TickerUpdate } from "@trading-ui-lab/shared-ui";

/** Shape of an individual-symbol full ticker push, e.g. `btcusdt@ticker`. */
interface BinanceTickerMessage {
  e: "24hrTicker";
  s: string;
  c: string;
  P: string;
}

/** The `{"result":null,"id":1}` ack Binance sends back for every SUBSCRIBE/UNSUBSCRIBE call. */
interface BinanceRpcAck {
  result: unknown;
  id: number;
}

/**
 * Parses one raw `/ws` message into a `TickerUpdate`, or `null` for
 * anything that isn't a ticker push (the SUBSCRIBE/UNSUBSCRIBE ack, or any
 * other event type this feed doesn't render).
 *
 * Unlike `!miniTicker@arr` (see shared-ui's binanceTickerFeed.ts), the full
 * per-symbol `@ticker` stream already carries `P`, Binance's own
 * precomputed 24h price-change percent — no need to derive it from open vs
 * close here. That is the one payload difference worth calling out: this
 * variant subscribes to fewer symbols at once (only what's visible) so the
 * larger per-message payload of the full ticker doesn't cost what it would
 * across the entire firehose, and it saves a floating-point derivation.
 */
export function parseWindowedTickerMessage(raw: string): TickerUpdate | null {
  const payload = JSON.parse(raw) as BinanceTickerMessage | BinanceRpcAck;
  if ("e" in payload && payload.e === "24hrTicker") {
    return {
      symbol: payload.s,
      price: Number(payload.c),
      changePercent: Number(payload.P),
    };
  }
  return null;
}

/** `BTCUSDT` -> `btcusdt@ticker`, the individual-symbol ticker stream name Binance's SUBSCRIBE expects. */
export function symbolToTickerStream(symbol: string): string {
  return `${symbol.toLowerCase()}@ticker`;
}

export interface SubscribeRpcMessage {
  method: "SUBSCRIBE" | "UNSUBSCRIBE";
  params: string[];
  id: number;
}

/** Builds one JSON-RPC SUBSCRIBE call covering every given symbol, per Binance's `{"method","params","id"}` shape. */
export function buildSubscribeMessage(symbols: string[], id: number): SubscribeRpcMessage {
  return { method: "SUBSCRIBE", params: symbols.map(symbolToTickerStream), id };
}

/** Builds one JSON-RPC UNSUBSCRIBE call covering every given symbol. */
export function buildUnsubscribeMessage(symbols: string[], id: number): SubscribeRpcMessage {
  return { method: "UNSUBSCRIBE", params: symbols.map(symbolToTickerStream), id };
}
