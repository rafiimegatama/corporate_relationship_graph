import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 20000,
    hookTimeout: 20000,
    // Test files share one real Postgres instance (see scripts/reset-test-db.sh
    // — intentionally not mocked). Sequential execution avoids cross-file
    // truncation races against that shared database.
    fileParallelism: false,
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
