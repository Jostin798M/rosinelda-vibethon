import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de punta a punta en un navegador real.
 * Cada prueba corre dos veces: en tamaño de celular y de computador.
 * Usa el servidor de desarrollo del puerto 3210 (lo levanta si no está).
 */
const PUERTO = 3210; // el mismo de «pnpm dev»

export default defineConfig({
  testDir: "pruebas/e2e",
  // En desarrollo la primera visita a cada página la compila: damos margen.
  expect: { timeout: 15_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    locale: "es-EC",
    timezoneId: "America/Guayaquil",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    {
      name: "computador",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: `http://localhost:${PUERTO}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
