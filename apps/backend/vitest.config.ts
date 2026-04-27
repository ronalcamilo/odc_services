import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    testTimeout: 20000,
    setupFiles: ["./tests/helpers/setup.ts"],
    fileParallelism: false,
    pool: "forks",
    poolOptions: {
      forks: { singleFork: true },
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["src/modules/**", "src/lib/**", "src/db/**"],
      thresholds: { branches: 70, lines: 70, functions: 70, statements: 70 },
    },
  },
});
