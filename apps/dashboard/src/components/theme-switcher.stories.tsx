import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { ThemeSwitcher } from "./theme-switcher";

const meta: Meta<typeof ThemeSwitcher> = {
  title: "dashboard/ThemeSwitcher",
  component: ThemeSwitcher,
};
export default meta;

type Story = StoryObj<typeof ThemeSwitcher>;

export const Default: Story = {};

/**
 * Clicking a preset button applies data-theme to <html> immediately —
 * the actual mechanism the whole multi-theme system depends on, proven
 * here in isolation rather than only implied by the visual result.
 */
export const ClickingAPresetAppliesItImmediately: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const terminalButton = canvas.getByRole("button", { name: "Terminal" });

    await userEvent.click(terminalButton);

    await expect(terminalButton).toHaveAttribute("aria-pressed", "true");
    await expect(document.documentElement.getAttribute("data-theme")).toBe("terminal");
  },
};
