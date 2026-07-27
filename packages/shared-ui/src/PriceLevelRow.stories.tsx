import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PriceLevelRow } from "./PriceLevelRow";

const meta: Meta<typeof PriceLevelRow> = {
  title: "orderbook-zustand/PriceLevelRow",
  component: PriceLevelRow,
};
export default meta;

type Story = StoryObj<typeof PriceLevelRow>;

export const Bid: Story = { args: { price: 64512.34, size: 0.2841, side: "bid" } };
export const Ask: Story = { args: { price: 64513.01, size: 0.1024, side: "ask" } };

export const VeryLargePrice: Story = {
  args: { price: 1234567.89, size: 12345.6789, side: "bid" },
};

export const VeryTinySize: Story = {
  args: { price: 0.00012345, size: 0.00000001, side: "ask" },
};

export const ZeroSize: Story = {
  args: { price: 64500, size: 0, side: "bid" },
};
