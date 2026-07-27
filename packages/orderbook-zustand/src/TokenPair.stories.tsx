import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TokenPair } from "./TokenPair";

const meta: Meta<typeof TokenPair> = {
  title: "orderbook-zustand/TokenPair",
  component: TokenPair,
};
export default meta;

type Story = StoryObj<typeof TokenPair>;

export const Small: Story = { args: { base: "BTC", quote: "USDT", size: 18 } };
export const Large: Story = { args: { base: "ETH", quote: "USDT", size: 32 } };
export const UnknownToken: Story = { args: { base: "SOL", quote: "xyz", size: 24 } };
