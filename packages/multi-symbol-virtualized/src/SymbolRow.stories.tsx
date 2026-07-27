import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { SymbolRow } from "./SymbolRow";
import { useMultiSymbolStore } from "./store";

const meta: Meta<typeof SymbolRow> = {
  title: "multi-symbol-virtualized/SymbolRow",
  component: SymbolRow,
  decorators: [
    (Story) => {
      useMultiSymbolStore.setState({
        connectionState: "live",
        symbolIds: ["BTCUSDT", "ETHUSDT"],
        symbols: {
          BTCUSDT: { price: 64512.34, changePercent: 1.87 },
          ETHUSDT: { price: 3456.78, changePercent: -2.51 },
        },
      });
      return <Story />;
    },
  ],
};
export default meta;

type Story = StoryObj<typeof SymbolRow>;

export const Populated: Story = { args: { index: 0, style: {}, data: ["BTCUSDT", "ETHUSDT"] } };

export const AwaitingFirstTick: Story = {
  // Not in the seeded symbols map yet — renders a skeleton, same as a
  // symbol whose first !miniTicker@arr update hasn't landed yet.
  args: { index: 0, style: {}, data: ["SOLUSDT"] },
};

export const UpdatesWhenStoreChanges: Story = {
  args: { index: 0, style: {}, data: ["BTCUSDT", "ETHUSDT"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("64512.34")).toBeInTheDocument();

    useMultiSymbolStore.getState().applyTickers("live", [
      { symbol: "BTCUSDT", price: 65000.5, changePercent: 3.1 },
    ]);

    await expect(canvas.getByText("65000.50")).toBeInTheDocument();
  },
};
