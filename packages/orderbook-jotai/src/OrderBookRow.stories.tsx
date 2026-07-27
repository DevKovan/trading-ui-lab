import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getDefaultStore } from "jotai";
import { expect, within } from "storybook/test";
import { OrderBookRow } from "./OrderBookRow";
import { applyBookAtom, resetBookAtom } from "./store";

const store = getDefaultStore();

const meta: Meta<typeof OrderBookRow> = {
  title: "orderbook-jotai/OrderBookRow",
  component: OrderBookRow,
  decorators: [
    (Story) => {
      store.set(resetBookAtom);
      store.set(
        applyBookAtom,
        "live",
        [
          { price: 64512.34, size: 0.2841 },
          { price: 64512.01, size: 0.05 },
        ],
        [
          { price: 64513.01, size: 0.1024 },
          { price: 64513.5, size: 0.0032 },
        ],
      );
      return <Story />;
    },
  ],
};
export default meta;

type Story = StoryObj<typeof OrderBookRow>;

export const BidRow: Story = { args: { index: 0, side: "bid" } };
export const AskRow: Story = { args: { index: 0, side: "ask" } };

export const EmptyIndex: Story = {
  // Index past the seeded levels — renders a skeleton placeholder, same
  // as a book that hasn't filled every row yet, rather than nothing.
  args: { index: 10, side: "bid" },
};

/**
 * Interaction test: writing to applyBookAtom is reflected in the rendered
 * output — proves the row reads live from the atom rather than static
 * seed data, the Jotai counterpart to the Zustand variant's same check.
 */
export const UpdatesWhenStoreChanges: Story = {
  args: { index: 0, side: "bid" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("64512.34")).toBeInTheDocument();

    store.set(
      applyBookAtom,
      "live",
      [
        { price: 64599.99, size: 1 },
        { price: 64512.01, size: 0.05 },
      ],
      [],
    );

    await expect(canvas.getByText("64599.99")).toBeInTheDocument();
  },
};
