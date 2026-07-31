import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("benchmark index page", () => {
  test("renders both study cards and navigates from the home page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Benchmark/ }).click();
    await expect(page).toHaveURL(/\/benchmark$/);

    await expect(page.getByRole("heading", { name: "Benchmark", level: 1 })).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);

    await expect(page.getByRole("link", { name: /Order book: Zustand vs Jotai/ })).toHaveAttribute(
      "href",
      "/benchmark/order-book",
    );
    await expect(page.getByRole("link", { name: /Multi-symbol: firehose vs windowed/ })).toHaveAttribute(
      "href",
      "/benchmark/multi-symbol",
    );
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

test.describe("order-book benchmark study page", () => {
  test("renders the TL;DR and the featured production table, with the dev-mode pass collapsed", async ({
    page,
  }) => {
    await page.goto("/benchmark/order-book");

    await expect(page.getByRole("heading", { name: "Order book: Zustand vs Jotai", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "TL;DR" })).toBeVisible();

    const prodTable = page.getByRole("table", { name: "Order book benchmark results, production build, averaged" });
    await expect(prodTable).toBeVisible();
    // 2 variants x 4 load levels = 8 result rows, plus the header row.
    await expect(prodTable.getByRole("row")).toHaveCount(9);

    // The preliminary dev-mode table is present in the DOM but collapsed
    // inside a <details> disclosure until the reader opts in.
    const devTable = page.getByRole("table", { name: "Order book benchmark results", exact: true });
    await expect(devTable).not.toBeVisible();
    await page.locator("summary", { hasText: "Preliminary dev-mode pass" }).click();
    await expect(devTable).toBeVisible();
    await expect(devTable.getByRole("row")).toHaveCount(9);
  });

  test("links back to the benchmark index", async ({ page }) => {
    await page.goto("/benchmark/order-book");
    await page.getByRole("link", { name: /Benchmark/ }).click();
    await expect(page).toHaveURL(/\/benchmark$/);
  });

  test("is axe-clean in the default theme", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/benchmark/order-book");
    await expect(page.getByRole("heading", { name: "Order book: Zustand vs Jotai", level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("is responsive at mobile width: no page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/benchmark/order-book");
    await expect(page.getByRole("heading", { name: "Order book: Zustand vs Jotai", level: 1 })).toBeVisible();

    const overflowX = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowX).toBeLessThanOrEqual(1);
  });
});

test.describe("multi-symbol benchmark study page", () => {
  test("renders the TL;DR and the featured production table, with the dev-mode pass collapsed", async ({
    page,
  }) => {
    await page.goto("/benchmark/multi-symbol");

    await expect(
      page.getByRole("heading", { name: "Multi-symbol dashboard: firehose vs windowed", level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "TL;DR" })).toBeVisible();

    const prodTable = page.getByRole("table", { name: "Multi-symbol benchmark results, production build" });
    await expect(prodTable).toBeVisible();
    // 2 variants x 2 phases x 2 runs = 8 result rows, plus the header row.
    await expect(prodTable.getByRole("row")).toHaveCount(9);

    const devTable = page.getByRole("table", { name: "Multi-symbol benchmark results", exact: true });
    await expect(devTable).not.toBeVisible();
    await page.locator("summary", { hasText: "Preliminary dev-mode pass" }).click();
    await expect(devTable).toBeVisible();
    await expect(devTable.getByRole("row")).toHaveCount(9);
  });

  test("links back to the benchmark index", async ({ page }) => {
    await page.goto("/benchmark/multi-symbol");
    await page.getByRole("link", { name: /Benchmark/ }).click();
    await expect(page).toHaveURL(/\/benchmark$/);
  });

  test("is axe-clean in the default theme", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/benchmark/multi-symbol");
    await expect(
      page.getByRole("heading", { name: "Multi-symbol dashboard: firehose vs windowed", level: 1 }),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("is responsive at mobile width: no page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/benchmark/multi-symbol");
    await expect(
      page.getByRole("heading", { name: "Multi-symbol dashboard: firehose vs windowed", level: 1 }),
    ).toBeVisible();

    const overflowX = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowX).toBeLessThanOrEqual(1);
  });
});
