import { expect, test } from "@playwright/test";
import { abrirMenu, ingresar, irA } from "./ayudas";

test.describe("ajustes", () => {
  test("el administrador cambia el IVA; los errores se explican junto al campo", async ({
    page,
  }, info) => {
    // Cambia datos compartidos: se ejecuta en un solo dispositivo para no
    // chocar con la misma prueba corriendo en paralelo en el otro.
    test.skip(info.project.name !== "computador", "Modifica el IVA compartido");
    await ingresar(page, "admin");
    await irA(page, "Ajustes");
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
    await caja.goto("/panel/caja");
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
