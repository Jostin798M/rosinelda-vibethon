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

/** En el celular el menú está en un cajón: lo abre si hace falta. */
export async function abrirMenu(page: Page) {
  const boton = page.getByRole("button", { name: "Menú" });
  // El cajón existe solo en pantallas angostas (menos de lg = 1024 px). Se
  // decide por el ancho y no por si el botón ya se ve: puede estar cargando.
  if ((page.viewportSize()?.width ?? 1280) < 1024) {
    // Con el servidor cargado, el primer toque puede llegar antes de que
    // la página esté lista: se reintenta hasta que el cajón se abra.
    const cajon = page.getByRole("dialog", { name: "Menú" });
    await expect(async () => {
      if (!(await cajon.isVisible())) await boton.click({ timeout: 2000 });
      await expect(cajon).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });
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
