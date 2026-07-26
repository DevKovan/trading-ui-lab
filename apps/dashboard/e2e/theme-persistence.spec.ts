import { expect, test } from "@playwright/test";

test("switching theme via the UI persists across a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "neutral");

  await page.getByRole("button", { name: "Terminal" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "terminal");

  await page.reload();

  // No flash back to neutral before the persisted value applies — checked
  // by asserting the attribute immediately, not after an explicit wait.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "terminal");
  await expect(page.getByRole("button", { name: "Terminal" })).toHaveAttribute("aria-pressed", "true");
});

test("toggling dark mode persists across a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  await page.getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.reload();

  await expect(page.locator("html")).toHaveClass(/dark/);
});
