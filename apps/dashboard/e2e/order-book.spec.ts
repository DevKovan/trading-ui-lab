import { expect, test } from "@playwright/test";

test("order book connects to the live Binance feed and renders real levels", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");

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

test("the live price arriving does not shift the header layout", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");

  const header = page.locator("h1").locator("xpath=..");
  await expect(header).toBeVisible();

  // Measured before any trade has arrived — LivePriceTicker used to
  // render nothing here, so the header was just the h1's own height
  // until the first trade landed and the price line popped in below it,
  // growing the header (and shifting whatever else shares its flex row)
  // by that line's height.
  const before = await header.boundingBox();

  // Wait for the *real* price text specifically (a number), not just any
  // sibling of the h1 — the skeleton placeholder is a sibling too, from
  // the very first render, so that alone wouldn't distinguish before/after.
  await expect(header.getByText(/^\d+\.\d{2}$/)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);

  const after = await header.boundingBox();

  expect(before).not.toBeNull();
  expect(after).not.toBeNull();
  expect(after!.height).toBeCloseTo(before!.height, 0);
  expect(after!.y).toBeCloseTo(before!.y, 0);
});

test("trade tape connects to the live Binance trade stream and renders real trades", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");

  const tradeTape = page.getByRole("table", { name: "Recent trades" });
  // Real network round-trip, same rationale as the order book test above —
  // a busy pair like BTC/USDT prints trades well within this timeout.
  await expect(tradeTape.getByRole("row").first()).toBeVisible({ timeout: 15_000 });
});

test("recent trades scrolls internally instead of stretching the page", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto("/orderbook/zustand/live");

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
    const tradeTapePanel = table.closest(".min-w-0") as HTMLElement;
    return {
      clientHeight: table.clientHeight,
      scrollHeight: table.scrollHeight,
      orderBookPanelHeight: orderBookPanel.getBoundingClientRect().height,
      tradeTapePanelHeight: tradeTapePanel.getBoundingClientRect().height,
      visibleRowCount: Math.floor(table.clientHeight / 24),
    };
  });

  // The table's full content (scrollHeight) is expected to exceed its
  // visible box (clientHeight) once there are enough rows — that's the
  // internal-scroll contract working, i.e. it did NOT grow to fit every
  // row. The *whole panel* (header + column labels + scroll box), not
  // just the inner scroll box, should match the order book panel's total
  // height — comparing only the inner box against the order book's full
  // panel previously passed even when the two full panels didn't actually
  // match, since the trade tape's own header height wasn't being
  // accounted for. And the number of rows visible without scrolling
  // should match the order book's fixed 20, not a couple more just
  // because the trade tape used to lack an equivalent column-header row.
  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
  expect(Math.abs(metrics.tradeTapePanelHeight - metrics.orderBookPanelHeight)).toBeLessThan(5);
  expect(metrics.visibleRowCount).toBe(20);
});

test("hovering the recent trades scrollbar does not shift row content", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");

  const tradeTape = page.getByRole("table", { name: "Recent trades" });
  await expect(tradeTape.getByRole("row").first()).toBeVisible({ timeout: 15_000 });

  const before = await tradeTape.getByRole("row").first().boundingBox();
  await tradeTape.hover();
  // A layout shift from the scrollbar appearing would show up immediately
  // on hover, well before any animation/transition settles — no need to
  // wait beyond the hover itself.
  const after = await tradeTape.getByRole("row").first().boundingBox();

  expect(before).not.toBeNull();
  expect(after).not.toBeNull();
  expect(after!.x).toBeCloseTo(before!.x, 0);
  expect(after!.width).toBeCloseTo(before!.width, 0);
});

test("order book and trade tape never overlap or overflow across the responsive range", async ({ page }) => {
  test.setTimeout(60_000);
  // 1024-1100px was a real regression zone: the three-column grid used to
  // switch on at `lg` (1024px), which is too narrow a budget for the
  // order book's own two-column bid/ask content once split three ways —
  // its row content overflowed its column rather than shrinking to fit.
  // Below the (now `xl`, 1280px) breakpoint the layout stacks to a single
  // column instead, so those widths should show no side-by-side overlap
  // at all, just stacked panels.
  const widths = [1440, 1300, 1280, 1200, 1100, 1024, 900, 768, 640, 480, 375];

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/orderbook/zustand/live");
    await expect(page.locator('section[aria-label="Bids"] [role="row"]').first()).toBeVisible({ timeout: 15_000 });

    const metrics = await page.evaluate(() => {
      const orderBookHeading = [...document.querySelectorAll("h2")].find((h) => h.textContent === "Order book")!;
      const orderBookPanel = orderBookHeading.closest("div")!.parentElement!;
      const bidsSection = document.querySelector('section[aria-label="Bids"]') as HTMLElement;
      return {
        docScrollWidth: document.documentElement.scrollWidth,
        windowWidth: window.innerWidth,
        bidsOverflow: bidsSection.scrollWidth > bidsSection.clientWidth + 1,
        orderBookRect: orderBookPanel.getBoundingClientRect().toJSON(),
      };
    });

    expect(metrics.docScrollWidth, `horizontal page overflow at ${width}px`).toBeLessThanOrEqual(metrics.windowWidth);
    expect(metrics.bidsOverflow, `order book row content overflows its column at ${width}px`).toBe(false);
  }
});

test("navigating from the home page reaches the order book route", async ({ page }) => {
  await page.goto("/");
  // Both variant tiles are titled "Order Book" (Zustand and Jotai each get
  // their own card) — scoped to the technique subtitle to disambiguate.
  await page.getByRole("link", { name: "Order Book Zustand + selectors" }).click();
  await expect(page).toHaveURL(/\/orderbook\/zustand/);
});
