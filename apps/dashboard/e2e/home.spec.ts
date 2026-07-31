import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("home page", () => {
  test("renders the finding, the video, all four variant links, and the benchmark link", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: /Subscription granularity, not state library choice, determines whether a real-time UI survives high-frequency updates\./,
        level: 1,
      }),
    ).toBeVisible();

    await expect(page.locator("video source[src='/media/orderbook-zustand.webm']")).toBeAttached();

    await expect(page.getByRole("link", { name: /Zustand \+ selectors/ })).toHaveAttribute(
      "href",
      "/orderbook/zustand",
    );
    await expect(page.getByRole("link", { name: /Jotai atom-per-level/ })).toHaveAttribute(
      "href",
      "/orderbook/jotai",
    );
    await expect(page.getByRole("link", { name: /react-window \+ Zustand/ })).toHaveAttribute(
      "href",
      "/multi-symbol/virtualized",
    );
    await expect(page.getByRole("link", { name: /windowed subscriptions/i })).toHaveAttribute(
      "href",
      "/multi-symbol/windowed",
    );

    await expect(page.getByRole("link", { name: /Benchmark/ })).toHaveAttribute("href", "/benchmark");
  });

  test("is axe-clean in the default theme", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("is responsive at mobile width: no page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const overflowX = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowX).toBeLessThanOrEqual(1);
  });
});
