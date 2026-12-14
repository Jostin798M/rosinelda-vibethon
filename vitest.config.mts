import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // Las pruebas de integración abren una base SQLite real por archivo.
    pool: "forks",
    // En el CI la máquina a veces va lenta: más margen que los 5 s por defecto.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
