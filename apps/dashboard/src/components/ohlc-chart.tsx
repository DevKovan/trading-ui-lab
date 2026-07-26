"use client";

import { useKlineFeed, type Candle } from "@trading-ui-lab/orderbook-zustand";
import {
  CandlestickSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";

export interface OhlcChartProps {
  symbol: string;
  interval?: string;
}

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

/**
 * lightweight-charts owns its own imperative update API — chart/series
 * creation and every data update happen in refs and effects, never React
 * state, so a live tick never triggers a React re-render. Colors are
 * read from the current theme's CSS variables and pushed to the chart
 * via applyOptions whenever the theme changes (watched via
 * MutationObserver on <html>'s class/data-theme attributes), since
 * lightweight-charts has no notion of CSS variables itself.
 */
export function OhlcChart({ symbol, interval = "1m" }: OhlcChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const colors = readThemeColors();
    const chart = createChart(container, {
      layout: { background: { color: "transparent" }, textColor: colors.text },
      grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
      width: container.clientWidth,
      height: 420,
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
      chart.applyOptions({ width: container.clientWidth });
    });
    resizeObserver.observe(container);

    return () => {
      themeObserver.disconnect();
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useKlineFeed(symbol, interval, {
    onInitial: (candles) => {
      seriesRef.current?.setData(candles.map(toChartCandle));
    },
    onUpdate: ({ candle }) => {
      seriesRef.current?.update(toChartCandle(candle));
    },
  });

  return <div ref={containerRef} className="w-full" />;
}
