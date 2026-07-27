import { expect, test } from "@playwright/test";

test("search input has a plain 'Search' placeholder, not the current symbol", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");
  await expect(page.getByRole("combobox", { name: "Search trading pairs" })).toHaveAttribute("placeholder", "Search");
});

test("Ctrl/Cmd+K focuses and opens the search from anywhere on the page", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");
  const input = page.getByRole("combobox", { name: "Search trading pairs" });

  await page.locator("body").click();
  await expect(input).not.toBeFocused();

  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
  await expect(page.getByRole("listbox", { name: "Trading pair results" })).toBeVisible();
});

test("Escape closes the results and blurs the input", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");
  const input = page.getByRole("combobox", { name: "Search trading pairs" });

  await input.click();
  await expect(page.getByRole("listbox", { name: "Trading pair results" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox", { name: "Trading pair results" })).toBeHidden();
  await expect(input).not.toBeFocused();
});

test("the Cmd+K hint sizes the ⌘ symbol and K letter separately, not as one bare string", async ({ page }) => {
  // Forced regardless of the host OS actually running this test (a CI
  // runner is typically Linux) — the ⌘-vs-Ctrl+ choice is a separate,
  // already-covered concern; this test is specifically about the Mac
  // hint's glyph-sizing fix, which needs to render deterministically to
  // assert on.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "platform", { value: "MacIntel" });
  });
  await page.goto("/orderbook/zustand/live");
  const kbd = page.locator("kbd");
  await expect(kbd).toHaveText("⌘K");

  // A literal "⌘K" string renders the ⌘ glyph visibly smaller/fainter
  // than the K at the same font-size in most fonts — the fix wraps each
  // in its own span so the symbol can be sized up independently. This
  // asserts the structure that fix depends on, not just that the text
  // "looks right" (which isn't something a DOM assertion can judge).
  const spans = kbd.locator("span");
  await expect(spans).toHaveCount(2);
  const fontSizes = await spans.evaluateAll((els) => els.map((el) => getComputedStyle(el).fontSize));
  expect(fontSizes[0]).not.toBe(fontSizes[1]);
});

test("each result shows both the base and quote token icons", async ({ page }) => {
  await page.goto("/orderbook/zustand/live");
  await page.getByRole("combobox", { name: "Search trading pairs" }).click();

  const firstResult = page.getByRole("option").first();
  // TokenPair renders two aria-hidden icon spans stacked with an overlap
  // offset — asserting there are two, not one, is what distinguishes this
  // from the single-icon treatment it replaced.
  await expect(firstResult.locator("span[aria-hidden]")).toHaveCount(2);
});

test("selecting a different pair swaps in exactly one order book and one trade tape, not duplicates", async ({
  page,
}) => {
  await page.goto("/orderbook/zustand/live");
  await expect(page.getByText("LIVE").first()).toBeVisible({ timeout: 15_000 });

  await page.getByRole("combobox", { name: "Search trading pairs" }).click();
  await page.getByRole("option", { name: "ETH/USDT" }).click();

  await expect(page.getByRole("heading", { name: "ETH/USDT", level: 1 })).toBeVisible();
  // OrderBookLive and TradeTapeLive are grid siblings, each keyed off the
  // symbol — a past bug gave them the *same* key string, which is a
  // sibling-uniqueness violation React silently mishandles by duplicating
  // rendered output instead of erroring. Asserting exactly one of each
  // catches that class of regression even if the console warning that
  // originally surfaced it goes unnoticed.
  await expect(page.getByRole("heading", { name: "Order book" })).toHaveCount(1);
  await expect(page.getByRole("table", { name: "Recent trades" })).toHaveCount(1);
  await expect(page.locator('section[aria-label="Bids"] [role="row"]')).toHaveCount(20);
});
