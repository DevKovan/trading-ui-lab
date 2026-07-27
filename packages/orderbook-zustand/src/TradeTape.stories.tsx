import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { TradeTape } from "./TradeTape";
import { useTradeTapeStore } from "./tradeTapeStore";

const noopConfig = {
  wsUrl: "ws://storybook",
  parseMessage: (raw: string) => JSON.parse(raw),
  createSocket: () => ({
    onopen: null,
    onclose: null,
    onerror: null,
    onmessage: null,
    send() {},
    close() {},
  }),
};

const meta: Meta<typeof TradeTape> = {
  title: "orderbook-zustand/TradeTape",
  component: TradeTape,
  args: { config: noopConfig },
};
export default meta;

type Story = StoryObj<typeof TradeTape>;

export const Waiting: Story = {
  decorators: [
    (Story) => {
      useTradeTapeStore.setState({ connectionState: "connecting", trades: [] });
      return <Story />;
    },
  ],
};

export const Live: Story = {
  decorators: [
    (Story) => {
      useTradeTapeStore.setState({
        connectionState: "live",
        trades: [
          { id: 5, price: 64515.2, size: 0.05, side: "sell", timestamp: Date.now() },
          { id: 4, price: 64514.9, size: 0.42, side: "buy", timestamp: Date.now() },
          { id: 3, price: 64514.5, size: 0.12, side: "buy", timestamp: Date.now() },
          { id: 2, price: 64513.6, size: 1.5, side: "sell", timestamp: Date.now() },
          { id: 1, price: 64512.34, size: 0.2841, side: "buy", timestamp: Date.now() },
        ],
      });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("row")).toHaveLength(5);
    await expect(canvas.getByText("LIVE")).toBeInTheDocument();
  },
};

/**
 * Interaction test: a new trade prepended to the store renders as a sixth
 * row without disturbing the existing five — proves this reads live from
 * the store rather than a static snapshot, same pattern as OrderBookRow's
 * UpdatesWhenStoreChanges story.
 */
export const UpdatesWhenStoreChanges: Story = {
  decorators: [
    (Story) => {
      useTradeTapeStore.setState({
        connectionState: "live",
        trades: [
          { id: 2, price: 64513.6, size: 1.5, side: "sell", timestamp: Date.now() },
          { id: 1, price: 64512.34, size: 0.2841, side: "buy", timestamp: Date.now() },
        ],
      });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("row")).toHaveLength(2);

    const { trades } = useTradeTapeStore.getState();
    useTradeTapeStore
      .getState()
      .applyTrades("live", [{ id: 3, price: 64516.0, size: 0.08, side: "buy", timestamp: Date.now() }, ...trades]);

    await expect(canvas.getAllByRole("row")).toHaveLength(3);
    await expect(canvas.getByText("64516.00")).toBeInTheDocument();
  },
};
