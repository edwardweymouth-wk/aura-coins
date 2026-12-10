// @vitest-environment jsdom
// Runs each story, including its play function, as a test.
import { composeStories } from "@storybook/react-vite";
import { describe, it } from "vitest";

import * as stories from "./ValueCard.stories.tsx";

const { Rising, Falling, NoHistory } = composeStories(stories);

describe("ValueCard stories", () => {
  it("Rising", async () => {
    await Rising.run();
  });
  it("Falling", async () => {
    await Falling.run();
  });
  it("NoHistory", async () => {
    await NoHistory.run();
  });
});
