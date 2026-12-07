import { defineConfig } from "vitest/config";

// El motor se prueba en Node puro: sin DOM, sin Vue y sin navegador (RNF-33).
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
