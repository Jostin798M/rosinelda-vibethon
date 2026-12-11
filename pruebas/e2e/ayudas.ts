import { expect, type Page } from "@playwright/test";

export const CUENTAS = {
  admin: { correo: "admin@rosinelda.test", contrasena: "Admin-Rosinelda-2026" },
  cajero: { correo: "caja@rosinelda.test", contrasena: "Caja-Rosinelda-2026" },
} as const;

/** Inicia sesión desde la pantalla real de ingreso. */
export async function ingresar(
  page: Page,
  rol: keyof typeof CUENTAS,
  ruta = "/ingresar",
) {
  const { correo, contrasena } = CUENTAS[rol];
  await page.goto(ruta);
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill(contrasena);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/panel"));
}
