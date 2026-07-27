import { expect, test } from "@playwright/test";

test("order book connects to the live Binance feed and renders real levels", async ({ page }) => {
  await page.goto("/orderbook/zustand");

  // Real network round-trip (REST snapshot + WS handshake) — generous
  // timeout rather than mocking the feed, since proving the actual live
  // connection works end to end is the point of this route. Two "LIVE"
  // badges are visible on this page (order book + trade tape), so this
  // scopes to the order book's own panel rather than asserting on the
  // ambiguous page-wide text.
  const orderBookHeader = page.getByRole("heading", { name: "Order book" }).locator("xpath=..");
  await expect(orderBookHeader.getByText("LIVE", { exact: true })).toBeVisible({ timeout: 15_000 });

  const bidRows = page.getByRole("row").filter({ has: page.locator('[class*="text-bid"]') });
  await expect(bidRows.first()).toBeVisible();
});

test("trade tape connects to the live Binance trade stream and renders real trades", async ({ page }) => {
  await page.goto("/orderbook/zustand");

  const tradeTape = page.getByRole("table", { name: "Recent trades" });
  // Real network round-trip, same rationale as the order book test above —
  // a busy pair like BTC/USDT prints trades well within this timeout.
  await expect(tradeTape.getByRole("row").first()).toBeVisible({ timeout: 15_000 });
});

test("recent trades scrolls internally instead of stretching the page", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto("/orderbook/zustand");

  const tradeTape = page.getByRole("table", { name: "Recent trades" });
  await expect(tradeTape.getByRole("row").first()).toBeVisible({ timeout: 15_000 });

  // Let enough trades accumulate to guarantee real overflow past the
  // panel's own visible capacity (a bounded, ~400px panel fits roughly a
  // dozen-odd rows without scrolling) — if the scroll cap regressed back
  // to growing with content, the page would visibly balloon well before
  // this many rows landed. A busy pair like BTC/USDT clears this within
  // the timeout comfortably.
  await expect
    .poll(async () => tradeTape.getByRole("row").count(), { timeout: 20_000 })
    .toBeGreaterThan(40);

  const metrics = await page.evaluate(() => {
    const table = document.querySelector('[aria-label="Recent trades"]') as HTMLElement;
    const orderBookHeading = [...document.querySelectorAll("h2")].find((h) => h.textContent === "Order book")!;
    const orderBookPanel = orderBookHeading.closest("div")!.parentElement!;
    return {
      clientHeight: table.clientHeight,
      scrollHeight: table.scrollHeight,
      orderBookPanelHeight: orderBookPanel.getBoundingClientRect().height,
    };
  });

  // The table's full content (scrollHeight) is expected to exceed its
  // visible box (clientHeight) once there are enough rows — that's the
  // internal-scroll contract working, i.e. it did NOT grow to fit every
  // row. And its visible box should match the order book panel's height
  // (the actual "same height" requirement), not merely be "capped to
  // something" — a small tolerance covers sub-pixel/border rounding, not
  // a real mismatch.
  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
  expect(Math.abs(metrics.clientHeight - metrics.orderBookPanelHeight)).toBeLessThan(5);
});

test("navigating from the home page reaches the order book route", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Order Book/ }).click();
  await expect(page).toHaveURL(/\/orderbook\/zustand/);
});
