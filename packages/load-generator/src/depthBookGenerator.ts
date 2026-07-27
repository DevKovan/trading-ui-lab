import type { DepthDiff, DepthSnapshot, PriceLevel } from "@trading-ui-lab/ws-resilient-socket";

export interface SyntheticBookOptions {
  /** Price levels held per side. Defaults to 25 — comfortably covers the 20 rows the order book UI renders. */
  levelCount?: number;
  /** Center price the level ladder is built around. Defaults to 50_000 (BTC-ish magnitude, arbitrary otherwise). */
  basePrice?: number;
  /** Gap between adjacent levels. Defaults to 0.5. */
  tickSize?: number;
  /** Injectable RNG so tests can drive deterministic diffs. Defaults to Math.random. */
  random?: () => number;
}

export interface SyntheticBookState {
  bids: Map<number, number>;
  asks: Map<number, number>;
  lastUpdateId: number;
  random: () => number;
}

/**
 * Builds an initial synthetic order book — a resolved SyntheticBookState,
 * not just a DepthSnapshot, so the same object can keep being mutated by
 * nextDiff() across the life of one server run. lastUpdateId starts at an
 * arbitrary positive number (not 0) so a REST snapshot taken before any
 * diff has ever been produced still has a plausible-looking updateId.
 */
export function createSyntheticBook(options: SyntheticBookOptions = {}): SyntheticBookState {
  const levelCount = options.levelCount ?? 25;
  const basePrice = options.basePrice ?? 50_000;
  const tickSize = options.tickSize ?? 0.5;
  const random = options.random ?? Math.random;

  const bids = new Map<number, number>();
  const asks = new Map<number, number>();
  for (let i = 0; i < levelCount; i++) {
    const bidPrice = round2(basePrice - tickSize * (i + 1));
    const askPrice = round2(basePrice + tickSize * i);
    bids.set(bidPrice, round4(1 + random() * 5));
    asks.set(askPrice, round4(1 + random() * 5));
  }

  return { bids, asks, lastUpdateId: 1000, random };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

export function snapshotFromState(state: SyntheticBookState): DepthSnapshot {
  return {
    lastUpdateId: state.lastUpdateId,
    bids: toLevels(state.bids),
    asks: toLevels(state.asks),
  };
}

function toLevels(side: Map<number, number>): PriceLevel[] {
  return Array.from(side, ([price, size]) => ({ price, size }));
}

function pickRandomEntries<T>(entries: T[], count: number, random: () => number): T[] {
  const pool = [...entries];
  const picked: T[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const index = Math.floor(random() * pool.length);
    picked.push(pool.splice(index, 1)[0] as T);
  }
  return picked;
}

/**
 * Produces the next diff on top of `state`, mutating it in place and
 * advancing lastUpdateId by exactly 1 — matching Binance's real depth diff
 * shape closely enough (contiguous firstUpdateId/finalUpdateId per
 * message) that ws-resilient-socket's continuity check
 * (checkDiffContinuity in packages/ws-resilient-socket/src/sequenceGap.ts)
 * always sees "applies", never "gap", so a benchmark run doesn't spend
 * its soak time reconnecting instead of rendering.
 *
 * Each call perturbs 1-3 existing levels per side (never adds/removes a
 * level) — enough churn to be a realistic depth-diff rate without ever
 * risking a size of exactly 0, which the real feed's applyDiffToBook
 * (packages/ws-resilient-socket/src/book.ts) treats as "delete this
 * level" and would slowly shrink the synthetic book to nothing over a
 * long soak run.
 */
export function nextDiff(state: SyntheticBookState): DepthDiff {
  state.lastUpdateId += 1;
  const updateId = state.lastUpdateId;

  const bidPrices = pickRandomEntries(Array.from(state.bids.keys()), 1 + Math.floor(state.random() * 3), state.random);
  const askPrices = pickRandomEntries(Array.from(state.asks.keys()), 1 + Math.floor(state.random() * 3), state.random);

  const bids: PriceLevel[] = bidPrices.map((price) => {
    const size = round4(0.01 + state.random() * 5);
    state.bids.set(price, size);
    return { price, size };
  });
  const asks: PriceLevel[] = askPrices.map((price) => {
    const size = round4(0.01 + state.random() * 5);
    state.asks.set(price, size);
    return { price, size };
  });

  return { firstUpdateId: updateId, finalUpdateId: updateId, bids, asks };
}
