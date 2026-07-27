export interface DepthFeedOverrides {
  wsBase: string;
  restBase: string;
}

const DEFAULT_BENCH_HOST = "localhost:18787";

/**
 * Benchmark runs point the order book feed at a local synthetic depth
 * server (packages/load-generator) instead of the real Binance endpoints —
 * opted into via `?bench=1` on the page URL (and optionally
 * `&benchHost=<host:port>` if the generator isn't on the default port) so
 * the real live pages are completely unaffected unless explicitly asked
 * for. Returns undefined off that query param, which callers treat as
 * "use the real Binance endpoints" (createBinanceDepthConfig's default).
 */
export function getBenchmarkFeedOverrides(): DepthFeedOverrides | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get("bench") !== "1") {
    return undefined;
  }
  const host = params.get("benchHost") ?? DEFAULT_BENCH_HOST;
  return {
    wsBase: `ws://${host}`,
    restBase: `http://${host}/api/v3/depth`,
  };
}
