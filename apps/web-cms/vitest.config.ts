import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({
  esbuild: {jsx: "automatic"},
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src"), "e-boxes": path.resolve(import.meta.dirname, "node_modules/e-boxes/dist/index.es.js") } },
  test: { environment: "jsdom", include: ["tests/**/*.test.{ts,tsx}"], restoreMocks: true },
});
