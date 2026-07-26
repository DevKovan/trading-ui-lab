import { expect, test } from "@playwright/test";

test("order book connects to the live Binance feed and renders real levels", async ({ page }) => {
  await page.goto("/orderbook/zustand");

  // Real network round-trip (REST snapshot + WS handshake) — generous
  // timeout rather than mocking the feed, since proving the actual live
  // connection works end to end is the point of this route.
  await expect(page.getByText("live", { exact: true })).toBeVisible({ timeout: 15_000 });

  const bidRows = page.getByRole("row").filter({ has: page.locator('[class*="text-bid"]') });
  await expect(bidRows.first()).toBeVisible();
});

test("navigating from the home page reaches the order book route", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Order Book/ }).click();
  await expect(page).toHaveURL(/\/orderbook\/zustand/);
});
