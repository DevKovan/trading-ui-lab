import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SymbolTickerRow } from "./SymbolTickerRow";

const meta: Meta<typeof SymbolTickerRow> = {
  title: "multi-symbol-virtualized/SymbolTickerRow",
  component: SymbolTickerRow,
};
export default meta;

type Story = StoryObj<typeof SymbolTickerRow>;

export const Up: Story = { args: { symbol: "BTCUSDT", price: 64512.34, changePercent: 1.87 } };
export const Down: Story = { args: { symbol: "ETHUSDT", price: 3456.78, changePercent: -2.51 } };
export const Flat: Story = { args: { symbol: "BNBUSDT", price: 512.4, changePercent: 0 } };

export const SubCentAltcoin: Story = {
  args: { symbol: "PEPEUSDT", price: 0.00000823, changePercent: 14.2 },
};

export const LongSymbol: Story = {
  args: { symbol: "1000SATSUSDT", price: 0.00042, changePercent: -0.4 },
};
