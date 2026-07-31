import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const VARIANTS = [
  { name: "zustand", technique: "Zustand + selectors" },
  { name: "jotai", technique: "Jotai atom-per-level" },
];

for (const variant of VARIANTS) {
  test.describe(`${variant.name} explainer page`, () => {
    test("renders the explainer content", async ({ page }) => {
      await page.goto(`/orderbook/${variant.name}`);

      const heading = page.getByRole("heading", { name: "Order Book", level: 1 });
      await expect(heading).toBeVisible();
      await expect(heading.locator("xpath=..").getByText(variant.technique, { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "View live demo" })).toBeVisible();
      await expect(page.getByRole("img", { name: "Architecture diagram" })).toBeVisible();
      await expect(page.getByRole("img", { name: "Animated data flow diagram" })).toBeVisible();

      const related = page.getByRole("navigation", { name: "Related pages" });
      await expect(related).toBeVisible();
      // The three sibling variants plus the order-book benchmark study, not
      // a link back to the current page.
      await expect(related.getByRole("link")).toHaveCount(4);
      await expect(related.getByRole("link", { name: /Benchmark: Order book/ })).toHaveAttribute(
        "href",
        "/benchmark/order-book",
      );
    });

    test("the live-demo link navigates to /live and the live page still works", async ({ page }) => {
      await page.goto(`/orderbook/${variant.name}`);

      await page.getByRole("link", { name: "View live demo" }).click();
      await expect(page).toHaveURL(new RegExp(`/orderbook/${variant.name}/live$`));

      // Real network round-trip, same rationale as the existing live-page
      // specs: proving the relocated route still connects end to end.
      const orderBookHeader = page.getByRole("heading", { name: "Order book" }).locator("xpath=..");
      await expect(orderBookHeader.getByText("LIVE", { exact: true })).toBeVisible({ timeout: 15_000 });
    });

    test("is axe-clean in the default theme", async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          consoleErrors.push(msg.text());
        }
      });
      page.on("pageerror", (err) => consoleErrors.push(err.message));

      await page.goto(`/orderbook/${variant.name}`);
      await expect(page.getByRole("heading", { name: "Order Book", level: 1 })).toBeVisible();

      expect(consoleErrors).toEqual([]);

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test("is responsive at mobile width: no page overflow, diagram stages don't overlap", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/orderbook/${variant.name}`);
      await expect(page.getByRole("heading", { name: "Order Book", level: 1 })).toBeVisible();

      // The page itself must never grow wider than the viewport — the
      // data-flow diagram is allowed to scroll horizontally *within its own
      // card* (see data-flow-diagram.tsx's overflow-x-auto wrapper), but
      // that must never leak into the document as a whole.
      const overflowX = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflowX).toBeLessThanOrEqual(1);

      // Regression check for the architecture diagram specifically: every
      // stage box must be fully on-screen width-wise, and consecutive boxes
      // must not vertically overlap (a fixed box height that's too short
      // for wrapped text at this width was exactly the earlier bug).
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
}
