import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { LivePriceTicker } from "./LivePriceTicker";
import { useTradeTapeStore } from "./tradeTapeStore";

const meta: Meta<typeof LivePriceTicker> = {
  title: "orderbook-zustand/LivePriceTicker",
  component: LivePriceTicker,
};
export default meta;

type Story = StoryObj<typeof LivePriceTicker>;

export const NoTradesYet: Story = {
  decorators: [
    (Story) => {
      useTradeTapeStore.setState({ connectionState: "connecting", trades: [] });
      return <Story />;
    },
  ],
};

export const LatestPrice: Story = {
  decorators: [
    (Story) => {
      useTradeTapeStore.setState({
        connectionState: "live",
        trades: [{ id: 1, price: 64512.34, size: 0.2841, side: "buy", timestamp: Date.now() }],
      });
      return <Story />;
    },
  ],
};

/**
 * Interaction test: a new trade landing in the store updates the
 * displayed price and flashes it — proves this reads live from the store,
 * same pattern as OrderBookRow's UpdatesWhenStoreChanges story.
 */
export const UpdatesWhenStoreChanges: Story = {
  decorators: [
    (Story) => {
      useTradeTapeStore.setState({
        connectionState: "live",
        trades: [{ id: 1, price: 100, size: 1, side: "buy", timestamp: Date.now() }],
      });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("100.00")).toBeInTheDocument();

    useTradeTapeStore.setState({
      trades: [{ id: 2, price: 101, size: 1, side: "buy", timestamp: Date.now() }, ...useTradeTapeStore.getState().trades],
    });

    await expect(canvas.getByText("101.00")).toBeInTheDocument();
  },
};
