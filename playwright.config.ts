import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de punta a punta en un navegador real.
 * Cada prueba corre dos veces: en tamaño de celular y de computador.
 * Usa el servidor de desarrollo del puerto 3210 (lo levanta si no está).
 */
const PUERTO = 3210; // el mismo de «pnpm dev»

/** Pruebas marcadas para correr solas al final (ver «al-final»). */
const AL_FINAL = /@al-final/;

const escritorio = {
  ...devices["Desktop Chrome"],
  viewport: { width: 1440, height: 900 },
};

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
    { name: "celular", use: { ...devices["Pixel 7"] }, grepInvert: AL_FINAL },
    {
      name: "computador",
      use: escritorio,
      grepInvert: AL_FINAL,
    },
    // Lo que cambia datos que todas usan (el IVA) corre solo, después de
    // las demás: en paralelo, Caja veía el IVA de 12 % a medio cambiar.
    {
      name: "al-final",
      use: escritorio,
      grep: AL_FINAL,
      dependencies: ["celular", "computador"],
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: `http://localhost:${PUERTO}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
