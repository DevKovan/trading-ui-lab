export interface KlineIntervalInfo {
  value: string;
  label: string;
}

/**
 * Binance's actual valid kline intervals — 1m/5m/15m/30m/1h/4h/6h. "3h"
 * and "5h" (as originally asked for) don't exist on Binance's kline API;
 * 4h and 6h are the nearest real intervals and keep two distinct
 * multi-hour options rather than collapsing to the same one twice.
 */
export const CHART_INTERVALS: KlineIntervalInfo[] = [
  { value: "1m", label: "1m" },
  { value: "5m", label: "5m" },
  { value: "15m", label: "15m" },
  { value: "30m", label: "30m" },
  { value: "1h", label: "1h" },
  { value: "4h", label: "4h" },
  { value: "6h", label: "6h" },
];

export const DEFAULT_INTERVAL = CHART_INTERVALS[0]!.value;

/** Interval length in seconds — used to page backward by whole candles. */
export function intervalToSeconds(interval: string): number {
  const match = interval.match(/^(\d+)([mh])$/);
  if (!match) {
    throw new Error(`Unrecognized kline interval: "${interval}"`);
  }
  const [, amount, unit] = match;
  const n = Number(amount);
  return unit === "h" ? n * 3600 : n * 60;
}
