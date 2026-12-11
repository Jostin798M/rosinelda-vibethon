import type { Page } from "@playwright/test";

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

/** En el celular el menú está en un cajón: lo abre si hace falta. */
export async function abrirMenu(page: Page) {
  const boton = page.getByRole("button", { name: "Menú" });
  if (await boton.isVisible()) {
    await boton.click();
    await page.getByRole("dialog", { name: "Menú" }).waitFor();
  }
}

/** Va a una sección del panel desde el menú (lateral o cajón). */
export async function irA(page: Page, seccion: string) {
  await abrirMenu(page);
  await page.getByRole("link", { name: seccion, exact: true }).click();
}

/** Cierra sesión desde el menú (lateral o cajón). */
export async function salir(page: Page) {
  await abrirMenu(page);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
}
