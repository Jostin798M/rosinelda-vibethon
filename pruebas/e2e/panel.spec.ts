import { expect, type Page, test } from "@playwright/test";
import { entrarACaja, ingresar } from "./ayudas";

/** «$1.234,56» → 123456 centavos. */
const centavos = (texto: string) =>
  Math.round(Number(texto.replace(/[^\d,]/g, "").replace(",", ".")) * 100);

async function vendidoEnPanel(page: Page) {
  await page.goto("/panel");
  const cifra = page.getByText("Vendido hoy", { exact: true }).locator("..");
  return centavos((await cifra.locator("dd").first().textContent()) ?? "");
}

test.describe("panel de gestión", () => {
  test("administración: lo vendido hoy sube con una venta y coincide con las facturas; descarga el Excel", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "computador", "Crea una venta");
    test.slow();
    await ingresar(page, "admin");
    await expect(
      page.getByRole("region", { name: "Forma de pago" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Por cajero" }),
    ).toBeVisible();
    const antes = await vendidoEnPanel(page);

    // Mayra vende una Copa Tropical: $4,75 + IVA 15 % = $5,46.
    const caja = await browser.newPage();
    await ingresar(caja, "cajero");
    await entrarACaja(caja);
    await caja.getByLabel("Buscar producto").fill("copa tropical");
    await caja.getByRole("button", { name: "Agregar Copa Tropical" }).click();
    await caja
      .getByRole("complementary", { name: "Pedido" })
      .getByRole("button", { name: "Cobrar" })
      .click();
    const cobro = caja.getByRole("dialog", { name: "Cobrar" });
    await cobro.getByRole("button", { name: "Efectivo" }).click();
    await cobro.getByLabel("Recibido").fill("10");
    await cobro.getByRole("button", { name: /Cobrar \$/ }).click();
    await caja.waitForURL(/\/panel\/facturas\/\d+/);
    await caja.close();

    const despues = await vendidoEnPanel(page);
    expect(despues - antes).toBeGreaterThanOrEqual(546);

    // La misma cifra que el resumen de Facturas de hoy.
    await page.goto("/panel/facturas");
    const facturas = centavos(
      (await page
        .getByText("Vendido hoy", { exact: true })
        .locator("..")
        .locator("dd")
        .textContent()) ?? "",
    );
    expect(facturas).toBe(await vendidoEnPanel(page));

    const descarga = page.waitForEvent("download");
    await page.getByRole("link", { name: "Descargar en Excel" }).click();
    expect((await descarga).suggestedFilename()).toMatch(
      /^resumen-.*-hoy\.xlsx$/,
    );
  });

  test("caja ve solo lo suyo: sin cifras del local ni Excel", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await expect(page.getByText("Cobraste hoy", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Ir a la caja" }),
    ).toBeVisible();
    await expect(page.getByRole("region", { name: "Por cajero" })).toHaveCount(
      0,
    );
    await expect(page.getByRole("region", { name: "Por reponer" })).toHaveCount(
      0,
    );
    await expect(page.getByText(/Vendido hoy/)).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Descargar en Excel" }),
    ).toHaveCount(0);
    // Ni pidiendo el archivo directo.
    const r = await page.request.get("/panel/resumen/exportar");
    expect(r.status()).toBe(403);
  });
});
