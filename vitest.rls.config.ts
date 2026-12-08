import { defineConfig } from "vitest/config";

// Row-level security suite: runs against local Supabase (npm run db:start) or CI's service container.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/rls/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
