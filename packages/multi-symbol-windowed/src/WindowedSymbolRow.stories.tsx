import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { WindowedSymbolRow } from "./WindowedSymbolRow";
import { useWindowedSymbolStore } from "./store";

const meta: Meta<typeof WindowedSymbolRow> = {
  title: "multi-symbol-windowed/WindowedSymbolRow",
  component: WindowedSymbolRow,
  decorators: [
    (Story) => {
      useWindowedSymbolStore.setState({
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

type Story = StoryObj<typeof WindowedSymbolRow>;

export const Populated: Story = { args: { index: 0, style: {}, data: ["BTCUSDT", "ETHUSDT"] } };

export const AwaitingUniverseSnapshot: Story = {
  // Not yet in the symbols map — before the REST snapshot has resolved,
  // renders a skeleton the same way a symbol whose first ticker push
  // hasn't landed yet would in the other variant.
  args: { index: 0, style: {}, data: ["SOLUSDT"] },
};

export const UpdatesWhenSubscribedSymbolTicks: Story = {
  args: { index: 0, style: {}, data: ["BTCUSDT", "ETHUSDT"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("64512.34")).toBeInTheDocument();

    useWindowedSymbolStore.getState().applyTickers("live", [
      { symbol: "BTCUSDT", price: 65000.5, changePercent: 3.1 },
    ]);

    await expect(canvas.getByText("65000.50")).toBeInTheDocument();
  },
};
