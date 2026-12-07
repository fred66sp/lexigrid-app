import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

// La configuración de pruebas vive aquí porque Vitest comparte la pila de Vite.
export default defineConfig({
  plugins: [vue()],
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
