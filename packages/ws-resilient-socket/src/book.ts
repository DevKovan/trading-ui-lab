import type { DepthDiff, DepthSnapshot, PriceLevel } from "./types";

export interface OrderBook {
  bids: Map<number, number>;
  asks: Map<number, number>;
}

export function bookFromSnapshot(snapshot: DepthSnapshot): OrderBook {
  return {
    bids: new Map(snapshot.bids.map((level) => [level.price, level.size])),
    asks: new Map(snapshot.asks.map((level) => [level.price, level.size])),
  };
}

function applySide(side: Map<number, number>, updates: PriceLevel[]): void {
  for (const { price, size } of updates) {
    if (size === 0) {
      side.delete(price);
    } else {
      side.set(price, size);
    }
  }
}

/**
 * Applies a diff in place and returns the same book for chaining. A size of
 * 0 in a depth diff means "remove this price level" (Binance convention),
 * not "level with zero size".
 */
export function applyDiffToBook(book: OrderBook, diff: DepthDiff): OrderBook {
  applySide(book.bids, diff.bids);
  applySide(book.asks, diff.asks);
  return book;
}

function sortedLevels(side: Map<number, number>, direction: "desc" | "asc"): PriceLevel[] {
  const levels = Array.from(side, ([price, size]) => ({ price, size }));
  levels.sort((a, b) => (direction === "desc" ? b.price - a.price : a.price - b.price));
  return levels;
}

/** Bids sorted highest-first, asks sorted lowest-first — the display order for a book. */
export function bookToLevels(book: OrderBook): { bids: PriceLevel[]; asks: PriceLevel[] } {
  return {
    bids: sortedLevels(book.bids, "desc"),
    asks: sortedLevels(book.asks, "asc"),
  };
}
