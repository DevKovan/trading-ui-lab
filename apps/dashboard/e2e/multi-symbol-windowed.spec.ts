import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("multi-symbol windowed explainer page", () => {
  test("renders the explainer content", async ({ page }) => {
    await page.goto("/multi-symbol/windowed");

    const heading = page.getByRole("heading", { name: "Multi-Symbol Dashboard", level: 1 });
    await expect(heading).toBeVisible();
    await expect(
      heading.locator("xpath=..").getByText("Windowed subscriptions + Zustand", { exact: true }),
    ).toBeVisible();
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
    // Two sequential real-network waits (connection, then the REST symbol
    // snapshot resolving), same combined-timeout headroom rationale as
    // multi-symbol-virtualized.spec.ts's equivalent test.
    test.setTimeout(45_000);
    await page.goto("/multi-symbol/windowed");

    await page.getByRole("link", { name: "View live demo" }).click();
    await expect(page).toHaveURL(/\/multi-symbol\/windowed\/live$/);

    // Real network round-trip against Binance's /ws endpoint, same
    // rationale as the other live-page specs: proving the route actually
    // connects end to end, not mocking the feed.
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

    await page.goto("/multi-symbol/windowed");
    await expect(page.getByRole("heading", { name: "Multi-Symbol Dashboard", level: 1 })).toBeVisible();

    expect(consoleErrors).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("is responsive at mobile width: no page overflow, diagram stages don't overlap", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/multi-symbol/windowed");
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

test.describe("multi-symbol windowed live page", () => {
  test("the symbol list panel stays a fixed height and scrolls its rows internally", async ({ page }) => {
    test.setTimeout(45_000);
    await page.goto("/multi-symbol/windowed/live");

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

    // Unlike the virtualized variant (whose row count grows live as the
    // firehose streams new symbols in), this variant's full symbol
    // universe is already known from the REST snapshot the instant the
    // first row renders, so scrollHeight > clientHeight should already
    // hold as soon as the table has any rows, not just eventually.
    await expect
      .poll(async () => {
        const { clientHeight, scrollHeight } = await readScrollMetrics();
        return scrollHeight > clientHeight;
      }, { timeout: 15_000 })
      .toBe(true);

    expect((await readScrollMetrics()).clientHeight).toBeGreaterThan(100);
  });

  test("scrolling the list changes which symbols are subscribed (SUBSCRIBE/UNSUBSCRIBE fire over the WS connection)", async ({
    page,
  }) => {
    test.setTimeout(45_000);
    const wsMessages: string[] = [];
    page.on("websocket", (ws) => {
      if (!ws.url().includes("data-stream.binance.vision")) {
        return;
      }
      ws.on("framesent", (frame) => {
        if (typeof frame.payload === "string") {
          wsMessages.push(frame.payload);
        }
      });
    });

    await page.goto("/multi-symbol/windowed/live");
    const symbolTable = page.getByRole("table", { name: "Symbol prices" });
    await expect(symbolTable.getByRole("row").first()).toBeVisible({ timeout: 25_000 });

    // The initial visible range subscribes shortly after connecting.
    await expect.poll(() => wsMessages.some((m) => m.includes("SUBSCRIBE")), { timeout: 10_000 }).toBe(true);

    const beforeScrollCount = wsMessages.length;

    // Scroll the virtualized list far enough to swap the entire visible
    // window for a disjoint one, so the debounced diff has to unsubscribe
    // everything previously visible and subscribe an entirely new set.
    // Hover the panel first: page.mouse.wheel fires at the current mouse
    // position, which defaults to the page origin, outside the list's own
    // internal scroll container.
    await symbolTable.hover();
    await page.mouse.wheel(0, 8000);

    await expect
      .poll(() => wsMessages.length > beforeScrollCount, { timeout: 10_000 })
      .toBe(true);
    expect(wsMessages.slice(beforeScrollCount).some((m) => m.includes("UNSUBSCRIBE"))).toBe(true);
  });

  test("typing in the filter narrows the list without freezing the input", async ({ page }) => {
    test.setTimeout(45_000);
    await page.goto("/multi-symbol/windowed/live");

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
    await page.goto("/multi-symbol/windowed/live");

    const symbolTable = page.getByRole("table", { name: "Symbol prices" });
    await expect(symbolTable.getByRole("row").first()).toBeVisible({ timeout: 25_000 });

    const overflowX = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowX).toBeLessThanOrEqual(1);
  });

  test("navigating from the home page reaches the multi-symbol windowed route", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /windowed subscriptions/i }).click();
    await expect(page).toHaveURL(/\/multi-symbol\/windowed$/);
  });
});
