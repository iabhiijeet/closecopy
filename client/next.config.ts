import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// This app lives in `client/` while the repo root also contains a lockfile.
// Pin the build root so Next/Turbopack don't infer the wrong directory.
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: projectRoot,
  turbopack: { root: projectRoot },
  // Next.js only inlines NEXT_PUBLIC_* variables into browser bundles
  // automatically. These values are intentionally named without the PUBLIC
  // segment, so expose them explicitly for client components.
  env: {
    ...(process.env.NEXT_API_URL
      ? { NEXT_API_URL: process.env.NEXT_API_URL }
      : {}),
    ...(process.env.NEXT_RAZORPAY_KEY_ID
      ? { NEXT_RAZORPAY_KEY_ID: process.env.NEXT_RAZORPAY_KEY_ID }
      : {}),
  },
};

export default nextConfig;
