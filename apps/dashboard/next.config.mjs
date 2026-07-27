const isDev = process.env.NODE_ENV !== "production";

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
  // Dev-only extra: localhost origins, so a `?bench=1` benchmark run
  // (PLAN.md §5) can point at the synthetic load generator
  // (packages/load-generator) instead of real Binance — never present in
  // the production CSP, same isDev gating as 'unsafe-eval' above.
  `connect-src 'self' https://data-api.binance.vision wss://data-stream.binance.vision${isDev ? " http://localhost:* ws://localhost:*" : ""}`,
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
