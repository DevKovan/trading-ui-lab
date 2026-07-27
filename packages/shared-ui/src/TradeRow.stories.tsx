import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TradeRow } from "./TradeRow";

const meta: Meta<typeof TradeRow> = {
  title: "shared-ui/TradeRow",
  component: TradeRow,
};
export default meta;

type Story = StoryObj<typeof TradeRow>;

export const Buy: Story = { args: { price: 64512.34, size: 0.2841, side: "buy", time: Date.now() } };
export const Sell: Story = { args: { price: 64513.01, size: 0.1024, side: "sell", time: Date.now() } };

export const VeryLargePrice: Story = {
  args: { price: 1234567.89, size: 12345.6789, side: "buy", time: Date.now() },
};

export const VeryTinySize: Story = {
  args: { price: 0.00012345, size: 0.00000001, side: "sell", time: Date.now() },
};
