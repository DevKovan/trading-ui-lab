const CSP = [
  "default-src 'self'",
  // 'unsafe-inline' covers the theme-preset FOUC-prevention script (a
  // fixed, non-user-controlled string) and Next's own dev-mode injected
  // scripts/styles. A nonce/hash-based policy is the natural next
  // hardening step over this baseline.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  // Binance's public REST snapshot + WS depth stream — the only
  // third-party network access this app makes.
  "connect-src 'self' https://api.binance.com wss://stream.binance.com:9443",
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
