import { expect, type Locator, type Page } from "@playwright/test";

export const CUENTAS = {
  admin: { correo: "admin@rosinelda.test", contrasena: "Admin-Rosinelda-2026" },
  cajero: { correo: "caja@rosinelda.test", contrasena: "Caja-Rosinelda-2026" },
  cajero2: {
    correo: "caja2@rosinelda.test",
    contrasena: "Caja2-Rosinelda-2026",
  },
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

/**
 * Deja a este cajero en la caja pedida, abierta (con $20 si hace falta).
 * Si ya estaba en otra, se cambia. Termina en Venta rápida.
 */
export async function entrarACaja(page: Page, caja = "Caja 1") {
  await page.goto("/panel/caja");
  const titulo = page.getByRole("heading", { name: "¿En qué caja estás?" });
  const buscar = page.getByLabel("Buscar producto");
  await expect(titulo.or(buscar)).toBeVisible();
  if (await buscar.isVisible()) {
    if ((await page.getByText(`Estás en ${caja}`, { exact: true }).count()) > 0)
      return;
    await pasarmeACaja(page, caja);
  } else {
    const zona = page.getByRole("main");
    const estoy = zona.getByRole("button", { name: `Entrar a ${caja}` });
    const abrir = zona.getByRole("button", { name: `Abrir ${caja}` });
    await expect(estoy.or(abrir)).toBeVisible();
    if (await estoy.isVisible()) {
      await estoy.click();
    } else {
      await abrir.click();
      await zona.getByLabel("Fondo para dar vuelto").fill("20");
      await zona.getByRole("button", { name: `Abrir ${caja}` }).click();
    }
  }
  await expect(
    page.getByText(`Estás en ${caja}`, { exact: true }),
  ).toBeAttached();
  await expect(buscar).toBeVisible();
}

/**
 * Administración, para cobrar en las pruebas sin quitarle la caja a nadie
 * (una persona por caja): crea la Caja 3 si no existe y entra en ella.
 */
export async function entrarACajaPropia(page: Page) {
  const caja = "Caja 3";
  await page.goto("/panel/ajustes/cajas");
  const existe = page.getByRole("textbox", { name: `Nombre de ${caja}` });
  const nueva = page.getByLabel("Nombre de la caja nueva");
  await expect(existe.or(nueva).first()).toBeVisible();
  if (!(await existe.isVisible())) {
    await nueva.fill(caja);
    await page.getByRole("button", { name: "+ Agregar caja" }).click();
    await expect(existe).toBeVisible();
  }
  await entrarACaja(page, caja);
}

/**
 * Con una caja ya abierta, se pasa a otra con «Cambiarme de caja»: se lleva
 * su cajón. Si la otra la usa alguien, se intercambian.
 */
export async function pasarmeACaja(page: Page, caja: string) {
  await page.getByRole("button", { name: "Cambiarme de caja" }).click();
  const dialogo = page.getByRole("dialog", { name: "Cambiarme de caja" });
  await dialogo
    .getByRole("radio", { name: new RegExp(`^${caja} `) })
    .check({ force: true });
  await dialogo
    .getByRole("button", {
      name: new RegExp(`^(Pasarme a ${caja}|Cambiarme con )`),
    })
    .click();
  await expect(dialogo).toBeHidden();
  await expect(
    page.getByText(`Estás en ${caja}`, { exact: true }),
  ).toBeAttached();
}

/**
 * Elige una opción en un selector de la app (no es un <select>): abre la
 * lista, escribe en el buscador si lo tiene y toca la opción.
 */
export async function elegir(
  zona: Page | Locator,
  etiqueta: string,
  opcion: string | RegExp,
) {
  const pagina =
    "page" in zona && typeof zona.page === "function"
      ? zona.page()
      : (zona as Page);
  await zona.getByLabel(etiqueta, { exact: true }).click();
  const lista = pagina.getByRole("listbox");
  await expect(lista).toBeVisible();
  const buscador = pagina.getByRole("combobox", { name: "Buscar" });
  if (typeof opcion === "string" && (await buscador.isVisible()))
    await buscador.fill(opcion);
  await lista.getByRole("option", { name: opcion }).first().click();
  await expect(lista).toBeHidden();
}
