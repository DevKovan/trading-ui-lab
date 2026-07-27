"use client";

import { fetchKlines, toHeikinAshi, useKlineFeed, type Candle } from "@trading-ui-lab/orderbook-zustand";
import { Skeleton } from "@trading-ui-lab/shared-ui";
import {
  CandlestickSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";

export type ChartType = "candles" | "heikin-ashi";

export interface OhlcChartProps {
  symbol: string;
  interval?: string;
  chartType?: ChartType;
}

/** A fixed, arbitrary silhouette — not real data, just enough visual variation to read as "a chart," not a block. */
const CHART_SKELETON_HEIGHTS = [35, 55, 40, 65, 50, 70, 45, 60, 38, 58, 48, 72, 42, 62, 52, 68, 44, 56, 46, 64];

function toChartCandle(candle: Candle) {
  return { time: candle.time as UTCTimestamp, open: candle.open, high: candle.high, low: candle.low, close: candle.close };
}

function readThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  const hsl = (token: string) => `hsl(${styles.getPropertyValue(token).trim()})`;
  return {
    text: hsl("--foreground"),
    grid: hsl("--border"),
    up: hsl("--bid"),
    down: hsl("--ask"),
  };
}

const HISTORY_PAGE_SIZE = 200;
/** Start fetching more history once the visible range gets this close to the oldest loaded candle. */
const LOAD_MORE_THRESHOLD = 20;

/**
 * lightweight-charts owns its own imperative update API — chart/series
 * creation and every data update happen in refs and effects, never React
 * state, so a live tick never triggers a React re-render. Colors are
 * read from the current theme's CSS variables and pushed to the chart
 * via applyOptions whenever the theme changes (watched via
 * MutationObserver on <html>'s class/data-theme attributes), since
 * lightweight-charts has no notion of CSS variables itself.
 *
 * Raw candles (never Heikin-Ashi-transformed) are kept in a ref as the
 * single source of truth; every render() call re-derives the displayed
 * series from that ref and calls setData — simpler and still fast enough
 * at a few-hundred-candle scale than maintaining separate incremental
 * state for "raw" vs "HA" vs "raw + more history prepended".
 */
export function OhlcChart({ symbol, interval = "1m", chartType = "candles" }: OhlcChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const rawCandlesRef = useRef<Candle[]>([]);
  const chartTypeRef = useRef<ChartType>(chartType);
  const loadingMoreRef = useRef(false);
  const noMoreHistoryRef = useRef(false);

  function render() {
    const display = chartTypeRef.current === "heikin-ashi" ? toHeikinAshi(rawCandlesRef.current) : rawCandlesRef.current;
    seriesRef.current?.setData(display.map(toChartCandle));
  }

  useEffect(() => {
    chartTypeRef.current = chartType;
    render();
    // render() intentionally omitted from deps: it closes over refs, not
    // props/state, and is stable in every way that matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartType]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const colors = readThemeColors();
    const chart = createChart(container, {
      // The library's license requires either this logo or a text
      // attribution + link to tradingview.com elsewhere on the page —
      // disabling it here only stays compliant because that link exists
      // right below the chart (see OhlcChart's returned JSX).
      layout: { background: { color: "transparent" }, textColor: colors.text, attributionLogo: false },
      grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
      width: container.clientWidth,
      // Falls back to 420 only for the (rare) case layout hasn't run yet
      // when this effect fires; the resize observer below corrects it
      // immediately after. Filling the container's actual height — set
      // by the parent grid stretching this panel to match the order
      // book's height — is what keeps the two panels the same height.
      height: container.clientHeight || 420,
      timeScale: { timeVisible: true },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: colors.up,
      downColor: colors.down,
      borderVisible: false,
      wickUpColor: colors.up,
      wickDownColor: colors.down,
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const applyThemeColors = () => {
      const next = readThemeColors();
      chart.applyOptions({
        layout: { background: { color: "transparent" }, textColor: next.text },
        grid: { vertLines: { color: next.grid }, horzLines: { color: next.grid } },
      });
      series.applyOptions({ upColor: next.up, downColor: next.down, wickUpColor: next.up, wickDownColor: next.down });
    };

    const themeObserver = new MutationObserver(applyThemeColors);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });

    const resizeObserver = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    });
    resizeObserver.observe(container);

    // Loads another page of history once the visible range scrolls or
    // zooms out near the oldest candle currently loaded — the "on
    // demand" part: nothing before what's already shown is fetched
    // until the user actually looks toward it.
    const onVisibleRangeChange = (range: { from: number; to: number } | null) => {
      if (!range || loadingMoreRef.current || noMoreHistoryRef.current) return;
      if (range.from > LOAD_MORE_THRESHOLD) return;

      const oldest = rawCandlesRef.current[0];
      if (!oldest) return;

      loadingMoreRef.current = true;
      fetchKlines(symbol, interval, { limit: HISTORY_PAGE_SIZE, endTime: oldest.time })
        .then((older) => {
          if (older.length === 0) {
            noMoreHistoryRef.current = true;
            return;
          }
          rawCandlesRef.current = [...older, ...rawCandlesRef.current];
          render();
        })
        .catch(() => {
          // A failed page fetch (rate limit, transient network error) just
          // means this scroll-back attempt didn't load anything — leaves
          // noMoreHistoryRef alone so the next scroll toward the edge
          // retries, rather than permanently giving up on real history
          // because of one bad request.
        })
        .finally(() => {
          loadingMoreRef.current = false;
        });
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(onVisibleRangeChange);

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onVisibleRangeChange);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
    // symbol/interval changes remount this component entirely (see
    // OrderBookZustandView's key), so this effect only runs once per
    // mount — it doesn't need them in its dependency array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [hasLoaded, setHasLoaded] = useState(false);

  useKlineFeed(symbol, interval, {
    onInitial: (candles) => {
      rawCandlesRef.current = candles;
      noMoreHistoryRef.current = false;
      render();
      setHasLoaded(true);
    },
    onUpdate: ({ candle }) => {
      const raw = rawCandlesRef.current;
      const last = raw[raw.length - 1];
      rawCandlesRef.current = last && last.time === candle.time ? [...raw.slice(0, -1), candle] : [...raw, candle];
      render();
    },
  });

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      {/* The chart canvas already fills the panel's full (correctly-sized,
         thanks to the order book's own skeleton rows keeping the shared
         row height stable from first paint) height — this only covers up
         the empty plot area while history is still being fetched, a
         separate concern from layout shift. Candlestick-shaped bars
         rather than plain horizontal lines, so it reads as "a chart is
         loading" rather than a generic placeholder. */}
      {!hasLoaded ? (
        <div aria-hidden className="absolute inset-0 flex items-end gap-1.5 overflow-hidden px-4 pb-8">
          {CHART_SKELETON_HEIGHTS.map((height, i) => (
            <Skeleton key={i} className="w-full" style={{ height: `${height}%` }} />
          ))}
        </div>
      ) : null}
      {/* Overlaid over the plot area, not the flex flow — lets the chart
         canvas claim the panel's full height instead of sharing it with a
         second line. Top-left is clear of lightweight-charts' own chrome
         (time axis along the bottom, price scale along the right), so no
         offset math is needed to dodge tick labels there. Still a
         visible, clickable link to tradingview.com, which is what the
         license requires. */}
      <a
        href="https://www.tradingview.com/"
        target="_blank"
        rel="noreferrer"
        className="absolute left-2 top-2 z-10 rounded bg-background/60 px-1 text-[8px] text-muted-foreground/50 hover:text-muted-foreground hover:underline"
      >
        Charts by TradingView
      </a>
    </div>
  );
}
