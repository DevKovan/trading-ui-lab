import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Vitest's default file glob would otherwise pick up e2e/*.spec.ts —
    // those are Playwright tests, and Playwright's own `test`/
    // `test.describe` calling convention crashes when Vitest tries to
    // run them as its own tests.
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
});
