import type { Candle } from "./binanceKlineFeed";

/**
 * Standard Heikin-Ashi transform. Each HA candle's open depends on the
 * *previous HA candle*, not the previous raw candle — so this has to run
 * over the whole ordered series from scratch, not per-candle in
 * isolation. Cheap enough at the few-hundred-candle scale a chart like
 * this holds that recomputing the full series on every update is
 * simpler and still correct, rather than maintaining incremental HA
 * state alongside the raw series.
 */
export function toHeikinAshi(candles: Candle[]): Candle[] {
  const result: Candle[] = [];
  let prevOpen: number | null = null;
  let prevClose: number | null = null;

  for (const candle of candles) {
    const haClose = (candle.open + candle.high + candle.low + candle.close) / 4;
    const haOpen: number =
      prevOpen === null || prevClose === null ? (candle.open + candle.close) / 2 : (prevOpen + prevClose) / 2;
    const haHigh = Math.max(candle.high, haOpen, haClose);
    const haLow = Math.min(candle.low, haOpen, haClose);

    result.push({ time: candle.time, open: haOpen, high: haHigh, low: haLow, close: haClose });
    prevOpen = haOpen;
    prevClose = haClose;
  }

  return result;
}
