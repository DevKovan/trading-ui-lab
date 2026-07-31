import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("benchmark page", () => {
  test("renders the order-book results table and navigates from the home page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Benchmark/ }).click();
    await expect(page).toHaveURL(/\/benchmark$/);

    await expect(page.getByRole("heading", { name: "Benchmark", level: 1 })).toBeVisible();
    const table = page.getByRole("table", { name: "Order book benchmark results", exact: true });
    await expect(table).toBeVisible();
    // 2 variants x 4 load levels = 8 result rows, plus the header row.
    await expect(table.getByRole("row")).toHaveCount(9);
  });

  test("renders the multi-symbol results table", async ({ page }) => {
    await page.goto("/benchmark");

    await expect(
      page.getByRole("heading", { name: "Multi-symbol dashboard: firehose vs windowed", level: 2 }),
    ).toBeVisible();
    const table = page.getByRole("table", { name: "Multi-symbol benchmark results", exact: true });
    await expect(table).toBeVisible();
    // 2 variants x 2 phases x 2 runs = 8 result rows, plus the header row.
    await expect(table.getByRole("row")).toHaveCount(9);
  });

  test("renders the production-build order-book results table", async ({ page }) => {
    await page.goto("/benchmark");

    await expect(
      page.getByRole("heading", { name: "Results, production build, 2026-07-31 (mean of 3 runs)", level: 2 }),
    ).toBeVisible();
    const table = page.getByRole("table", { name: "Order book benchmark results, production build, averaged" });
    await expect(table).toBeVisible();
    // 2 variants x 4 load levels = 8 result rows, plus the header row.
    await expect(table.getByRole("row")).toHaveCount(9);
  });

  test("renders the production-build multi-symbol results table", async ({ page }) => {
    await page.goto("/benchmark");

    const table = page.getByRole("table", { name: "Multi-symbol benchmark results, production build" });
    await expect(table).toBeVisible();
    // 2 variants x 2 phases x 2 runs = 8 result rows, plus the header row.
    await expect(table.getByRole("row")).toHaveCount(9);
  });

  test("is axe-clean in the default theme", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/benchmark");
    await expect(page.getByRole("heading", { name: "Benchmark", level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("is responsive at mobile width: no page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/benchmark");
    await expect(page.getByRole("heading", { name: "Benchmark", level: 1 })).toBeVisible();

    const overflowX = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowX).toBeLessThanOrEqual(1);
  });
});
