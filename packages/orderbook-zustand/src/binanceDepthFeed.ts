import type { DepthDiff, DepthSnapshot, PriceLevel, SocketManagerConfig } from "@trading-ui-lab/ws-resilient-socket";

const BINANCE_REST_BASE = "https://api.binance.com/api/v3/depth";
const BINANCE_WS_BASE = "wss://stream.binance.com:9443/ws";

type BinanceLevelTuple = [string, string];

function toPriceLevels(tuples: BinanceLevelTuple[]): PriceLevel[] {
  return tuples.map(([price, size]) => ({ price: Number(price), size: Number(size) }));
}

interface BinanceDepthSnapshotResponse {
  lastUpdateId: number;
  bids: BinanceLevelTuple[];
  asks: BinanceLevelTuple[];
}

export function parseBinanceSnapshot(payload: BinanceDepthSnapshotResponse): DepthSnapshot {
  return {
    lastUpdateId: payload.lastUpdateId,
    bids: toPriceLevels(payload.bids),
    asks: toPriceLevels(payload.asks),
  };
}

/** Shape of a `<symbol>@depth` diff message per Binance's spot WS API. */
interface BinanceDepthUpdateMessage {
  e: "depthUpdate";
  U: number;
  u: number;
  b: BinanceLevelTuple[];
  a: BinanceLevelTuple[];
}

export function parseBinanceDiffMessage(raw: string): DepthDiff {
  const payload = JSON.parse(raw) as BinanceDepthUpdateMessage;
  return {
    firstUpdateId: payload.U,
    finalUpdateId: payload.u,
    bids: toPriceLevels(payload.b),
    asks: toPriceLevels(payload.a),
  };
}

/**
 * Builds a SocketManagerConfig for a live Binance spot depth stream —
 * `wss://.../<symbol>@depth@100ms` for diffs, REST `/depth` for the
 * resync snapshot, matching the exact endpoints ws-resilient-socket's
 * resync logic was written against.
 */
export function createBinanceDepthConfig(symbol: string): SocketManagerConfig {
  const normalized = symbol.toUpperCase();
  return {
    wsUrl: `${BINANCE_WS_BASE}/${normalized.toLowerCase()}@depth@100ms`,
    async fetchSnapshot() {
      const response = await fetch(`${BINANCE_REST_BASE}?symbol=${normalized}&limit=1000`);
      if (!response.ok) {
        throw new Error(`Binance depth snapshot request failed with status ${response.status}`);
      }
      const payload = (await response.json()) as BinanceDepthSnapshotResponse;
      return parseBinanceSnapshot(payload);
    },
    parseMessage: parseBinanceDiffMessage,
  };
}
