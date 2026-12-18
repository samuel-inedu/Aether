import type { NextConfig } from "next";

const apiUrl = process.env.AETHER_API_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // The shared renderer ships TypeScript source (ADR-0017); Next compiles it with the app.
  transpilePackages: ["@aether/design-schema"],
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
