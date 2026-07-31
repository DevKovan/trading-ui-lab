const isDev = process.env.NODE_ENV !== "production";
// Explicit, defaults-off build flag for a locally-built production server
// used to re-run the benchmark against `next build && next start` (see
// BENCHMARK.md's "production build" methodology). Never set on the real
// deployed production build, so the public site's CSP is unaffected.
const benchMode = process.env.NEXT_PUBLIC_BENCH_MODE === "1";

const CSP = [
  "default-src 'self'",
  // 'unsafe-inline' covers the theme-preset FOUC-prevention script (a
  // fixed, non-user-controlled string) and Next's own dev-mode injected
  // scripts/styles. A nonce/hash-based policy is the natural next
  // hardening step over this baseline. 'unsafe-eval' is dev-only — Next's
  // Fast Refresh runtime uses eval() for HMR module swapping and breaks
  // without it; the production build never needs or gets it.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  // Binance's public REST snapshot + WS depth/trade/kline streams — the
  // only third-party network access this app makes. data-api/data-stream
  // .binance.vision is the unrestricted market-data mirror (see
  // binanceDepthFeed.ts), not api.binance.com/stream.binance.com directly.
  // Localhost origins are allowed in dev, or in a `benchMode` production
  // build, so a `?bench=1` benchmark run (PLAN.md §5) can point at the
  // synthetic load generator (packages/load-generator) instead of real
  // Binance — never present in the real deployed production CSP.
  `connect-src 'self' https://data-api.binance.vision wss://data-stream.binance.vision${isDev || benchMode ? " http://localhost:* ws://localhost:*" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [{ key: "Content-Security-Policy", value: CSP }],
      },
    ];
  },
};

export default nextConfig;
