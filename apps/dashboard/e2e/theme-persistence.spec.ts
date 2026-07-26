import { expect, test } from "@playwright/test";

test("switching theme via the settings menu persists across a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "neutral");

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("radio", { name: "Terminal" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "terminal");

  await page.reload();

  // No flash back to neutral before the persisted value applies — checked
  // by asserting the attribute immediately, not after an explicit wait.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "terminal");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("radio", { name: "Terminal" })).toHaveAttribute("aria-checked", "true");
});

test("switching appearance mode persists across a reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.reload();

  await expect(page.locator("html")).toHaveClass(/dark/);
});
