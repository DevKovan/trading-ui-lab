import { expect, test } from "@playwright/test";

test("switching symbols repeatedly never leaves the chart panel taller than the order book panel", async ({
  page,
}) => {
  test.setTimeout(60_000);

  // CPU-throttled so the timing window a past race needed (see below) is
  // wide enough to hit reliably instead of only intermittently.
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.goto("/orderbook/jotai/live");
  await expect(page.getByText("LIVE").first()).toBeVisible({ timeout: 15_000 });

  // A past bug: TradeTape remounts fresh on every symbol switch and used
  // to start its header-height measurement back at 0 until its own
  // layout effect corrected it, transiently exceeding the order book's
  // height and inflating the shared grid row. The chart panel then baked
  // that inflated height in permanently via lightweight-charts' own
  // pixel-based sizing (see OhlcChart), since nothing shrinks a grid row
  // back down once the chart itself becomes its tallest content. The race
  // only reproduced intermittently, so this switches through every
  // available pair to give it repeated chances to recur.
  const pairs = ["ETH/USDT", "BTC/USDT", "SOL/USDT", "BNB/USDT", "XRP/USDT"];

  for (const pair of pairs) {
    await page.getByRole("combobox", { name: "Search trading pairs" }).click();
    await page.getByRole("option", { name: pair }).click();
    await expect(page.getByRole("heading", { name: pair, level: 1 })).toBeVisible();
    await page.waitForTimeout(150);

    const metrics = await page.evaluate((label) => {
      const orderBookHeading = [...document.querySelectorAll("h2")].find((h) => h.textContent === "Order book")!;
      const orderBookPanel = orderBookHeading.closest("div")!.parentElement!;
      const chartHeading = [...document.querySelectorAll("h2")].find((h) => h.textContent === label)!;
      const chartPanel = chartHeading.closest("div")!.parentElement!;
      return {
        orderBookHeight: orderBookPanel.getBoundingClientRect().height,
        chartHeight: chartPanel.getBoundingClientRect().height,
      };
    }, pair);

    expect(Math.abs(metrics.chartHeight - metrics.orderBookHeight), `pair=${pair}`).toBeLessThan(10);
  }
});

test("navigating from the home page reaches the jotai order book route", async ({ page }) => {
  await page.goto("/");
  // Both variant tiles are titled "Order Book" (Zustand and Jotai each get
  // their own card) — scoped to the technique subtitle to disambiguate.
  await page.getByRole("link", { name: "Order Book Jotai atom-per-level" }).click();
  await expect(page).toHaveURL(/\/orderbook\/jotai/);
});
