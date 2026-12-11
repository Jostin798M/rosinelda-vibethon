import { expect, test } from "@playwright/test";
import { ingresar, irA } from "./ayudas";

test.describe("facturas", () => {
  test("se llega desde el menú, se filtra y se abre una", async ({ page }) => {
    await ingresar(page, "cajero");
    await irA(page, "Facturas");
    await expect(page.getByRole("heading", { name: "Facturas" })).toBeVisible();

    await page.getByRole("link", { name: "Todas" }).click();
    await expect(page.getByRole("link", { name: "Todas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const primera = page.getByRole("link", { name: /^Factura 001-/ }).first();
    await expect(primera).toBeVisible();
    const etiqueta = (await primera.getAttribute("aria-label")) ?? "";
    const numero = /001-\d{3}-\d{9}/.exec(etiqueta)?.[0] ?? "";

    await page.getByLabel("Buscar factura").fill(numero);
    await page.getByLabel("Buscar factura").press("Enter");
    await expect(page.getByRole("link", { name: /^Factura 001-/ })).toHaveCount(
      1,
    );
    await page.getByRole("link", { name: /^Factura 001-/ }).click();
    await expect(
      page.getByRole("article", { name: `Factura ${numero}` }),
    ).toBeVisible();
    await page.getByRole("link", { name: "← Todas las facturas" }).click();
    await expect(page.getByRole("heading", { name: "Facturas" })).toBeVisible();
  });
});
