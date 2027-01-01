import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1'],
  partialPrefetching: true,
  async redirects() {
    // Decision Analytics was split into two product pages
    return [{ source: '/platform/decision-analytics', destination: '/platform/ai-dashboards', permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
