// Baseline security headers — defense in depth for a LAN-only internal
// tool. App Router streams RSC payloads via inline <script> at runtime and
// several components use inline style={{ }}, so script-src/style-src keep
// 'unsafe-inline' rather than a per-request CSP nonce (would need
// middleware.ts to mint+thread a nonce; not worth it for an intranet app
// with no external script/style/image sources).
//
// 'unsafe-eval' is added to script-src ONLY in development: `next dev`'s
// HMR / React Fast Refresh evaluate code via eval, and without it the
// client bundle fails to execute (blank dropdowns, no interactivity) on
// every page in local dev. The production build (`next start`, what ships
// in Docker) does NOT use eval, so it keeps the stricter policy — verified:
// the LAN Docker stack serves fine with 'unsafe-eval' absent.
const isDev = process.env.NODE_ENV !== "production";
const scriptSrc = isDev ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" : "script-src 'self' 'unsafe-inline'";
const CSP = [
  "default-src 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), usb=(), payment=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
