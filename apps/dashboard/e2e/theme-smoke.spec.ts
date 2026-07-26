import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PRESETS = ["neutral", "terminal", "institutional", "high-contrast", "amber"];
const MODES = ["light", "dark"];

for (const preset of PRESETS) {
  for (const mode of MODES) {
    test.describe(`${preset} / ${mode}`, () => {
      test("home page loads with no console errors and is axe-clean", async ({ page }) => {
        const consoleErrors: string[] = [];
        page.on("console", (msg) => {
          if (msg.type() === "error") {
            consoleErrors.push(msg.text());
          }
        });
        page.on("pageerror", (err) => consoleErrors.push(err.message));

        await page.goto(`/?theme=${preset}&mode=${mode}`);
        await expect(page.getByRole("link", { name: "Trading UI Lab" })).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-theme", preset);

        expect(consoleErrors).toEqual([]);

        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    });
  }
}
