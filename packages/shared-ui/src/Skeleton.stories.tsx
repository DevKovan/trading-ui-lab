import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Skeleton } from "./Skeleton";

const meta: Meta<typeof Skeleton> = {
  title: "shared-ui/Skeleton",
  component: Skeleton,
};
export default meta;

type Story = StoryObj<typeof Skeleton>;

export const Bar: Story = { args: { className: "h-4 w-24" } };
export const Circle: Story = { args: { className: "h-8 w-8 rounded-full" } };
