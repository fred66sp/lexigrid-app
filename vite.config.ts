import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

// Vitest comparte esta configuración; las pruebas de interfaz declaran jsdom en su cabecera.
export default defineConfig({
  plugins: [vue()],
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
