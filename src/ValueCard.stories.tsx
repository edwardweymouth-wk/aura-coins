import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import type { ValuePoint } from "./types.ts";
import { ValueCard } from "./ValueCard.tsx";

const point = (date: string, value: number, change: number): ValuePoint => ({
  date,
  value,
  change,
  responses: 5,
});

const meta = {
  title: "ValueCard",
  component: ValueCard,
  decorators: [
    (Story) => (
      <main>
        <Story />
      </main>
    ),
  ],
} satisfies Meta<typeof ValueCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Rising: Story = {
  args: {
    series: [
      point("2026-12-07", 100, 0),
      point("2026-12-08", 102, 0.02),
      point("2026-12-09", 105.06, 0.03),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("105.06")).toBeInTheDocument();
    await expect(canvas.getByText(/rising/)).toBeInTheDocument();
    await expect(canvas.getByText(/\+3% on 2026-12-09/)).toBeInTheDocument();
    await expect(canvas.getByLabelText("Coin value")).toHaveClass(
      "card--rising",
    );
    await expect(
      canvas.getByRole("img", { name: "Coin value over time" }),
    ).toBeInTheDocument();
  },
};

export const Falling: Story = {
  args: {
    series: [
      point("2026-12-07", 100, 0),
      point("2026-12-08", 98, -0.02),
      point("2026-12-09", 94.08, -0.04),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("94.08")).toBeInTheDocument();
    await expect(canvas.getByText(/falling/)).toBeInTheDocument();
    await expect(canvas.getByText(/-4% on 2026-12-09/)).toBeInTheDocument();
    await expect(canvas.getByLabelText("Coin value")).toHaveClass(
      "card--falling",
    );
  },
};

export const NoHistory: Story = {
  args: { series: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("100")).toBeInTheDocument();
    await expect(canvas.getByText(/no finished days yet/)).toBeInTheDocument();
    await expect(canvas.getByLabelText("Coin value")).toHaveClass(
      "card--steady",
    );
  },
};
