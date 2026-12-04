import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Keep the original link-prefetch behaviour (silences the Next.js 16 warning that
  // appears when cacheComponents is on and this option is left unset).
  partialPrefetching: false,
};

export default nextConfig;
