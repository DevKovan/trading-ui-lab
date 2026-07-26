import type { Preview } from "@storybook/nextjs-vite";
import { THEME_PRESETS } from "../src/lib/theme-presets";
import "../src/app/globals.css";

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  globalTypes: {
    preset: {
      description: "Theme preset",
      toolbar: {
        title: "Preset",
        items: THEME_PRESETS.map((p) => ({ value: p.value, title: p.label })),
        dynamicTitle: true,
      },
    },
    mode: {
      description: "Light/dark mode",
      toolbar: {
        title: "Mode",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    preset: "neutral",
    mode: "light",
  },
  decorators: [
    (Story, context) => {
      const { preset, mode } = context.globals;
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", preset ?? "neutral");
        document.documentElement.classList.toggle("dark", mode === "dark");
      }
      return (
        <div className="bg-background p-6 text-foreground">
          <Story />
        </div>
      );
    },
  ],
};

export default preview;
