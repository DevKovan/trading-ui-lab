import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("multi-symbol virtualized explainer page", () => {
  test("renders the explainer content", async ({ page }) => {
    await page.goto("/multi-symbol/virtualized");

    const heading = page.getByRole("heading", { name: "Multi-Symbol Dashboard", level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading.locator("xpath=..").getByText("react-window + Zustand", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "View live demo" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Architecture diagram" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Animated data flow diagram" })).toBeVisible();

    const related = page.getByRole("navigation", { name: "Related pages" });
    await expect(related).toBeVisible();
    // The three sibling variants plus the multi-symbol benchmark study, not
    // a link back to the current page.
    await expect(related.getByRole("link")).toHaveCount(4);
    await expect(related.getByRole("link", { name: /Benchmark: Multi-symbol/ })).toHaveAttribute(
      "href",
      "/benchmark/multi-symbol",
    );
  });

  test("the live-demo link navigates to /live and the live page connects", async ({ page }) => {
    // Two sequential real-network waits (connection, then first ticker
    // batch), each with its own generous 15s timeout — their combined
    // worst case can approach Playwright's 30s default test timeout, same
    // rationale as order-book.spec.ts's "recent trades scrolls internally"
    // test.
    test.setTimeout(45_000);
    await page.goto("/multi-symbol/virtualized");

    await page.getByRole("link", { name: "View live demo" }).click();
    await expect(page).toHaveURL(/\/multi-symbol\/virtualized\/live$/);

    // Real network round-trip against the combined all-market ticker
    // stream, same rationale as the order book live-page specs: proving
    // the route actually connects end to end, not mocking the feed.
    await expect(page.getByText("LIVE", { exact: true })).toBeVisible({ timeout: 25_000 });

    const symbolTable = page.getByRole("table", { name: "Symbol prices" });
    await expect(symbolTable.getByRole("row").first()).toBeVisible({ timeout: 25_000 });
  });

  test("is axe-clean in the default theme", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/multi-symbol/virtualized");
    await expect(page.getByRole("heading", { name: "Multi-Symbol Dashboard", level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("is responsive at mobile width: no page overflow, diagram stages don't overlap", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/multi-symbol/virtualized");
    await expect(page.getByRole("heading", { name: "Multi-Symbol Dashboard", level: 1 })).toBeVisible();

    const overflowX = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowX).toBeLessThanOrEqual(1);

    const stages = page.getByTestId("architecture-stage");
    const count = await stages.count();
    expect(count).toBeGreaterThan(0);

    const boxes = await stages.evaluateAll((elements) =>
      elements.map((el) => {
        const rect = el.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, right: rect.right };
      }),
    );

    for (const box of boxes) {
      expect(box.right).toBeLessThanOrEqual(375);
    }
    for (let i = 0; i < boxes.length - 1; i++) {
      expect(boxes[i]!.bottom).toBeLessThanOrEqual(boxes[i + 1]!.top);
    }
  });
});

test.describe("multi-symbol virtualized live page", () => {
  test("the symbol list panel stays a fixed height and scrolls its rows internally as more symbols stream in", async ({
    page,
  }) => {
    // Real network connection wait, then a real poll for enough distinct
    // symbols to overflow the panel — same combined-timeout headroom
    // rationale as the explainer page's "connects" test above.
    test.setTimeout(45_000);
    await page.goto("/multi-symbol/virtualized/live");

    const symbolTable = page.getByRole("table", { name: "Symbol prices" });
    await expect(symbolTable.getByRole("row").first()).toBeVisible({ timeout: 25_000 });

    const readScrollMetrics = () =>
      page.evaluate(() => {
        const table = document.querySelector('[aria-label="Symbol prices"]') as HTMLElement;
        const scrollBox = [...table.querySelectorAll<HTMLElement>("div")].find(
          (el) => getComputedStyle(el).overflow === "auto",
        );
        return { clientHeight: scrollBox?.clientHeight ?? 0, scrollHeight: scrollBox?.scrollHeight ?? 0 };
      });

    // react-window's own scroll container is the div with overflow:auto
    // mounted inside the panel — its clientHeight is the fixed height this
    // page gives the panel (regression check for the AutoSizer/flex
    // min-height:auto collapse documented in the package README: if that
    // bug came back, this would silently measure 0 instead of failing
    // loudly). Its scrollHeight is itemCount * rowHeight, which grows as
    // more distinct symbols arrive over the combined ticker stream — once
    // enough have streamed in to exceed the panel's visible capacity,
    // scrollHeight must exceed clientHeight: the list scrolls internally
    // instead of the panel (or the page) growing to fit every row.
    await expect
      .poll(async () => {
        const { clientHeight, scrollHeight } = await readScrollMetrics();
        return scrollHeight > clientHeight;
      }, { timeout: 15_000 })
      .toBe(true);

    expect((await readScrollMetrics()).clientHeight).toBeGreaterThan(100);
  });

  test("typing in the filter narrows the list without freezing the input", async ({ page }) => {
    test.setTimeout(45_000);
    await page.goto("/multi-symbol/virtualized/live");

    const symbolTable = page.getByRole("table", { name: "Symbol prices" });
    await expect(symbolTable.getByRole("row").first()).toBeVisible({ timeout: 25_000 });

    const filterInput = page.getByRole("searchbox", { name: "Filter symbols" });
    await filterInput.fill("BTC");
    await expect(filterInput).toHaveValue("BTC");

    await expect
      .poll(
        async () => {
          const rows = await symbolTable.getByRole("row").allTextContents();
          return rows.length > 0 && rows.every((row) => row.includes("BTC"));
        },
        { timeout: 10_000 },
      )
      .toBe(true);
  });

  test("is responsive at mobile width: no page overflow", async ({ page }) => {
    test.setTimeout(45_000);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/multi-symbol/virtualized/live");

    const symbolTable = page.getByRole("table", { name: "Symbol prices" });
    await expect(symbolTable.getByRole("row").first()).toBeVisible({ timeout: 25_000 });

    const overflowX = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowX).toBeLessThanOrEqual(1);
  });

  test("navigating from the home page reaches the multi-symbol route", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /react-window \+ Zustand/ }).click();
    await expect(page).toHaveURL(/\/multi-symbol\/virtualized$/);
  });
});
