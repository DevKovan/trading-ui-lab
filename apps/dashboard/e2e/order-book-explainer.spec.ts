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
  });
}
