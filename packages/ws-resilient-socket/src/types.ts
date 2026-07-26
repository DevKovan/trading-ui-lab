export type ConnectionState =
  | "disconnected"
  | "connecting"
  | "syncing"
  | "live"
  | "stale"
  | "reconnecting";

export interface PriceLevel {
  price: number;
  size: number;
}

/** REST snapshot of the full order book (Binance `depth` endpoint shape). */
export interface DepthSnapshot {
  lastUpdateId: number;
  bids: PriceLevel[];
  asks: PriceLevel[];
}

/** Incremental diff frame from the depth diff WS stream. */
export interface DepthDiff {
  firstUpdateId: number;
  finalUpdateId: number;
  bids: PriceLevel[];
  asks: PriceLevel[];
}
