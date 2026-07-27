import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TradeRowSkeleton } from "./TradeRowSkeleton";

const meta: Meta<typeof TradeRowSkeleton> = {
  title: "shared-ui/TradeRowSkeleton",
  component: TradeRowSkeleton,
};
export default meta;

type Story = StoryObj<typeof TradeRowSkeleton>;

export const Default: Story = {};
