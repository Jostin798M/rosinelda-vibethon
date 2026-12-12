import { expect, type Page, test } from "@playwright/test";
import { abrirMenu, entrarACaja, ingresar, irA } from "./ayudas";

/**
 * Abre una sección de Ajustes desde la portada (en el computador el
 * submenú tiene el mismo enlace: se usa el de la portada en los dos).
 */
async function abrirSeccion(page: Page, titulo: string) {
  await page
    .getByRole("main")
    .getByRole("link", { name: new RegExp(`^${titulo}`) })
    .filter({ visible: true })
    .last()
    .click();
  await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
}

test.describe("ajustes", () => {
  test("Ajustes está por secciones: portada, submenú y volver", async ({
    page,
  }, info) => {
    await ingresar(page, "admin");
    await irA(page, "Ajustes");
    // En el computador no se repiten las secciones en tarjetas: se abre
    // directo la primera.
    if (info.project.name !== "celular")
      await expect(
        page.getByRole("textbox", { name: "Dirección" }),
      ).toBeVisible();
    await abrirSeccion(page, "Cajas");
    await expect(
      page.getByRole("textbox", { name: "Nombre de Caja 1" }),
    ).toBeVisible();
    if (info.project.name === "celular") {
      await page
        .getByRole("main")
        .getByRole("link", { name: "Ajustes", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: "Ajustes" }),
      ).toBeVisible();
    } else {
      const submenu = page.getByRole("navigation", {
        name: "Secciones de ajustes",
      });
      await expect(
        submenu.getByRole("link", { name: "Cajas" }),
      ).toHaveAttribute("aria-current", "page");
      await submenu.getByRole("link", { name: "El local" }).click();
      await expect(
        page.getByRole("textbox", { name: "Dirección" }),
      ).toBeVisible();
    }
  });

  test("el administrador cambia el IVA; los errores se explican junto al campo @al-final", async ({
    page,
  }, info) => {
    // Cambia el IVA que usan todas: corre sola, al final (proyecto «al-final»).
    test.skip(info.project.name !== "al-final", "Modifica el IVA compartido");
    await ingresar(page, "admin");
    await irA(page, "Ajustes");
    await abrirSeccion(page, "Impuestos y facturación");
    const iva = page.getByLabel("IVA", { exact: true });
    await expect(iva).toHaveValue("15");

    await iva.fill("150");
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(
      page.getByText("El IVA debe ser un porcentaje entre 0 y 100"),
    ).toBeVisible();
    await expect(iva).toHaveValue("150");

    await iva.fill("12");
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Ajustes guardados" }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("IVA", { exact: true })).toHaveValue("12");

    // Se deja como estaba para las demás pruebas.
    await page.getByLabel("IVA", { exact: true }).fill("15");
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Ajustes guardados" }),
    ).toBeVisible();
  });

  test("administración agrega, edita y quita una cuenta; caja la ve al cobrar", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "computador", "Modifica datos compartidos");
    test.slow();
    await ingresar(page, "admin");
    await irA(page, "Ajustes");
    await abrirSeccion(page, "Cuentas para transferencias");

    await page.getByRole("button", { name: "Agregar cuenta" }).click();
    const dialogo = page.getByRole("dialog", { name: "Agregar cuenta" });
    await dialogo.getByRole("button", { name: "Agregar cuenta" }).click();
    await expect(dialogo.getByText("Elige el banco.")).toBeVisible();

    await dialogo.getByText("Produbanco").click();
    await dialogo.getByLabel("Número de cuenta").fill("1209 8765 43");
    await dialogo.getByLabel("Titular", { exact: true }).fill("Prueba E2E");
    await dialogo.getByLabel("Cédula o RUC del titular").fill("1710034065");
    await dialogo.getByRole("button", { name: "Agregar cuenta" }).click();
    await expect(dialogo).toBeHidden();
    await expect(page.getByText("12098765 43")).toHaveCount(0);
    await expect(page.getByText("1209876543")).toBeVisible();

    await page
      .getByRole("button", { name: "Editar cuenta de Produbanco 1209876543" })
      .click();
    const editar = page.getByRole("dialog", { name: "Editar cuenta" });
    await editar.getByText("Corriente").click();
    await editar.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(editar).toBeHidden();

    // Caja la ve al cobrar con transferencia.
    const caja = await browser.newPage();
    await ingresar(caja, "cajero");
    await entrarACaja(caja);
    await caja.getByLabel("Buscar producto").fill("copa mix");
    await caja.getByRole("button", { name: "Agregar Copa Mix" }).click();
    await caja
      .getByRole("complementary", { name: "Pedido" })
      .getByRole("button", { name: /^Cobrar/ })
      .click();
    const cobro = caja.getByRole("dialog", { name: "Cobrar" });
    await cobro.getByRole("button", { name: "Transferencia" }).click();
    await expect(cobro.getByText("1209876543")).toBeVisible();
    await expect(cobro.getByText(/Produbanco\s*· Corriente/)).toBeVisible();
    await caja.close();

    await page
      .getByRole("button", { name: "Quitar cuenta de Produbanco 1209876543" })
      .click();
    await page.getByRole("button", { name: "Sí, quitar" }).click();
    await expect(page.getByText("1209876543")).toHaveCount(0);
  });

  test("el cajero no ve Ajustes y la URL directa da 403", async ({ page }) => {
    await ingresar(page, "cajero");
    await abrirMenu(page);
    await expect(page.getByRole("link", { name: "Ajustes" })).toHaveCount(0);
    await page.goto("/panel/ajustes");
    await expect(
      page.getByRole("heading", { name: /solo para administración/ }),
    ).toBeVisible();
    await expect(page.getByLabel("IVA", { exact: true })).toHaveCount(0);
  });
});
