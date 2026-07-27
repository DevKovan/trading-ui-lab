import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PriceLevelRowSkeleton } from "./PriceLevelRowSkeleton";

const meta: Meta<typeof PriceLevelRowSkeleton> = {
  title: "orderbook-zustand/PriceLevelRowSkeleton",
  component: PriceLevelRowSkeleton,
};
export default meta;

type Story = StoryObj<typeof PriceLevelRowSkeleton>;

export const Default: Story = {};
