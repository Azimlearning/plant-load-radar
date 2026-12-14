import type { NextConfig } from "next";

// The scaffold enabled `cacheComponents` and `partialPrefetching`. Both are opt-in and make
// server code stricter about dynamic data; this demo reads local files and has simple server
// routes, so they are off (rule 8: prefer the simpler option). Revisit with an ADR if needed.
// Security headers on every route (L8 review). No full CSP: Next.js inline scripts would need nonces, which is more
// machinery than a demo with no login and no third-party scripts needs.
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // A visitor's own voice note (ADR D-43) or photo (ADR D-48) is posted to a server action: 3 MB plus multipart overhead.
  experimental: { serverActions: { bodySizeLimit: "3.1mb" } },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // The dynamic pages read data/ at request time, which the build's file tracing cannot see. Without this the hosted
  // functions would start without the scenario, the manifest or the samples (ADR D-19).
  outputFileTracingIncludes: {
    "/*": ["./data/**/*"],
  },
  turbopack: {
    // Pin the project root: a stray package-lock.json higher up (e.g. in the home folder) otherwise confuses root detection.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
