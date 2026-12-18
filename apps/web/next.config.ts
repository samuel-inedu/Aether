import type { NextConfig } from "next";

const apiUrl = process.env.AETHER_API_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/aether/:path*", destination: `${apiUrl}/:path*` }];
  },
};

export default nextConfig;
