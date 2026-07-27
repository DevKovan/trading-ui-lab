import type { StreamManagerConfig } from "@trading-ui-lab/ws-resilient-socket";

// See binanceDepthFeed.ts for why this uses the .vision mirror rather than
// stream.binance.com directly (US-hosted CI geoblock).
const BINANCE_WS_BASE = "wss://data-stream.binance.vision/ws";

export interface TickerUpdate {
  symbol: string;
  price: number;
  changePercent: number;
}

/** Shape of one entry in Binance's combined `!miniTicker@arr` stream. */
interface BinanceMiniTickerMessage {
  e: "24hrMiniTicker";
  s: string;
  c: string;
  o: string;
}

/**
 * `!miniTicker@arr`, not the full `!ticker@arr`: both are documented
 * combined all-market streams, but `!ticker@arr`'s per-symbol payload
 * carries roughly twice the fields (bid/ask, weighted average, trade
 * count, ...) this UI never renders. In manual testing against both the
 * `.vision` mirror and `stream.binance.com` directly, `!ticker@arr` never
 * delivered a single frame in over 45s while `!miniTicker@arr` delivered
 * one within milliseconds on the same connection — consistent with the
 * larger stream's frames being big enough to get silently dropped by
 * whatever's in the network path, a real risk for any deployment target
 * this app doesn't control. `!miniTicker@arr` carries the two fields
 * (`c` close/last price, `o` period-open price, used to derive
 * `changePercent`) this dashboard actually displays, at a fraction of the
 * bytes over the wire — the right tradeoff at "hundreds of symbols,
 * updating continuously" scale even before the reliability difference.
 *
 * Each push is a batch of the symbols with a market event since the last
 * push, not a diff against a previous frame and not the full symbol
 * universe every time — there's no REST resync step here, unlike the
 * order book: there's nothing to reconcile a fresh connection against,
 * each batch is already self-contained. `applyTickerUpdates` (in
 * multi-symbol-virtualized) is what accumulates these batches into the
 * full known symbol set over time.
 */
export function parseBinanceTickerArrayMessage(raw: string): TickerUpdate[] {
  const payload = JSON.parse(raw) as BinanceMiniTickerMessage[];
  return payload.map((ticker) => {
    const open = Number(ticker.o);
    const close = Number(ticker.c);
    return {
      symbol: ticker.s,
      price: close,
      changePercent: open === 0 ? 0 : ((close - open) / open) * 100,
    };
  });
}

/**
 * Builds a StreamManagerConfig for the combined all-market mini-ticker
 * stream. `maxItems: 1` is deliberate: createStreamManager's "keep the
 * last N items, newest first" model is built for append-only streams like
 * the trade tape, where each item is one small event. Here each "item" is
 * already a batch of symbols that changed in that push, so only the
 * latest batch is ever needed, not a history of them.
 */
export function createBinanceTickerStreamConfig(): StreamManagerConfig<TickerUpdate[]> {
  return {
    wsUrl: `${BINANCE_WS_BASE}/!miniTicker@arr`,
    parseMessage: parseBinanceTickerArrayMessage,
    maxItems: 1,
  };
}
