import { expect, test } from "@playwright/test";
import { abrirMenu, entrarACaja, ingresar, irA } from "./ayudas";

test.describe("promociones", () => {
  test("administración crea una promoción, caja la ve aplicada y luego se quita", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "computador", "Modifica datos compartidos");
    test.slow();
    await ingresar(page, "admin");
    await irA(page, "Promociones");
    await expect(
      page.getByRole("heading", { name: "Lo que más tienes" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "+ Nueva promoción" }).click();
    const dialogo = page.getByRole("dialog", { name: "Nueva promoción" });
    const opcion = dialogo.getByRole("option", { name: /^Copa Frisky/ });
    await dialogo
      .getByLabel("Producto", { exact: true })
      .selectOption((await opcion.getAttribute("value")) ?? "");
    await dialogo.getByLabel("Precio de promoción").fill("5");
    await expect(dialogo.getByText(/Debe quedar por debajo/)).toBeVisible();
    await dialogo.getByLabel("Precio de promoción").fill("3,50");
    await expect(dialogo.getByText(/\$4,50 → \$3,50/)).toBeVisible();
    await dialogo.getByLabel("Nombre", { exact: true }).fill("Prueba Frisky");
    await dialogo.getByLabel("Etiqueta corta (opcional)").fill("E2E");
    await dialogo.getByRole("button", { name: "Crear promoción" }).click();
    await expect(dialogo).toBeHidden();
    const valenHoy = page.getByRole("region", { name: "Valen hoy" });
    await expect(valenHoy.getByText("Prueba Frisky")).toBeVisible();

    // Caja la ve aplicada (y no tiene la sección).
    const caja = await browser.newPage();
    await ingresar(caja, "cajero");
    await abrirMenu(caja);
    await expect(caja.getByRole("link", { name: "Promociones" })).toHaveCount(
      0,
    );
    await entrarACaja(caja);
    await caja.getByLabel("Buscar producto").fill("copa frisky");
    const frisky = caja.getByRole("button", {
      name: "Agregar Copa Frisky (promoción Prueba Frisky)",
    });
    await expect(frisky).toContainText("$3,50");
    await frisky.click();
    // $3,50 + IVA 15 % = $4,03
    await expect(
      caja
        .getByRole("complementary", { name: "Pedido" })
        .getByRole("button", { name: "Cobrar $4,03" }),
    ).toBeVisible();
    await caja.close();

    await page.getByRole("button", { name: "Quitar Prueba Frisky" }).click();
    await page.getByRole("button", { name: "Sí, quitar" }).click();
    await expect(page.getByText("Prueba Frisky")).toHaveCount(0);
  });
});
