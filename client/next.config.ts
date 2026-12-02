import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// This app lives in `client/` while the repo root also contains a lockfile.
// Pin the build root so Next/Turbopack don't infer the wrong directory.
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const apiOrigin = (
  process.env.NEXT_API_URL ?? "http://localhost:8080"
).replace(/\/$/, "");
const apiProxyTarget = /^https?:\/\//.test(apiOrigin)
  ? apiOrigin
  : `https://${apiOrigin}`;

const nextConfig: NextConfig = {
  outputFileTracingRoot: projectRoot,
  turbopack: { root: projectRoot },
  // The browser always calls this Next.js origin. Proxying every `/api/*`
  // request to the backend keeps Better Auth cookies first-party, so the OAuth
  // state cookie is stored and sent across Google's redirect. Without this,
  // the cookie is a third-party cookie on the Render domain and browsers drop
  // it, which makes the callback fail with `state_mismatch`.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiProxyTarget}/api/:path*`,
      },
    ];
  },
  // Next.js only inlines NEXT_PUBLIC_* variables into browser bundles
  // automatically. These values are intentionally named without the PUBLIC
  // segment, so expose them explicitly for client components.
  env: {
    ...(process.env.NEXT_RAZORPAY_KEY_ID
      ? { NEXT_RAZORPAY_KEY_ID: process.env.NEXT_RAZORPAY_KEY_ID }
      : {}),
  },
};

export default nextConfig;
