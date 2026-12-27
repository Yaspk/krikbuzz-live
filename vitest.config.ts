import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts, which only looks inside client/.
export default defineConfig({
  test: { testTimeout: 20_000, include: ['server/tests/**/*.test.ts'] },
});
