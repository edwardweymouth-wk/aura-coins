import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// GitHub Pages serves project sites from /<repo>/. Relative base works anywhere.
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: { environment: "node" },
});
