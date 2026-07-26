import { useEffect, useRef } from "react";
import type { Candle, KlineUpdate } from "./binanceKlineFeed";
import { fetchInitialKlines, getKlineWsUrl, parseBinanceKlineMessage } from "./binanceKlineFeed";

export interface UseKlineFeedCallbacks {
  onInitial: (candles: Candle[]) => void;
  onUpdate: (update: KlineUpdate) => void;
}

/**
 * Callback-based rather than returning state: a chart is the canonical
 * "leave React for the hot path" case (see PLAN.md's canvas-variant
 * rationale) — candle ticks can arrive multiple times a second, and a
 * charting library like lightweight-charts already owns imperative
 * update methods (`series.update`) that don't need a React re-render to
 * reach the screen. Routing ticks through this hook's own React state
 * first would just add reconciliation work with nothing to show for it.
 *
 * No resync/sequence-gap handling like the depth feed has: each kline
 * message is a self-contained snapshot of the current candle, not a
 * diff, so a missed message during a brief reconnect just means the
 * chart catches up on the next tick rather than needing to be replayed.
 */
export function useKlineFeed(symbol: string, interval: string, callbacks: UseKlineFeedCallbacks): void {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    let cancelled = false;

    fetchInitialKlines(symbol, interval)
      .then((candles) => {
        if (!cancelled) {
          callbacksRef.current.onInitial(candles);
        }
      })
      .catch(() => {
        // A failed initial fetch just means the chart starts empty and
        // fills in from live WS ticks — not worth surfacing as an error
        // state distinct from "still connecting".
      });

    const socket = new WebSocket(getKlineWsUrl(symbol, interval));
    socket.onmessage = (event) => {
      callbacksRef.current.onUpdate(parseBinanceKlineMessage(event.data));
    };

    return () => {
      cancelled = true;
      socket.close();
    };
  }, [symbol, interval]);
}
