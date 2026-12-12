import { expect, test } from "@playwright/test";
import { ingresar, irA } from "./ayudas";

test.describe("facturas", () => {
  test("caja ve solo las de su turno, sin totales ni Excel", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await page.goto("/panel/facturas");
    await expect(page.getByRole("heading", { name: "Facturas" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Periodo" })).toHaveCount(
      0,
    );
    await expect(page.getByRole("link", { name: /Excel/ })).toHaveCount(0);
    await expect(page.getByText(/turno/).first()).toBeVisible();
  });

  test("se llega desde el menú, se filtra y se abre una", async ({ page }) => {
    await ingresar(page, "admin");
    await irA(page, "Facturas");
    await expect(page.getByRole("heading", { name: "Facturas" })).toBeVisible();

    const periodo = page.getByRole("navigation", { name: "Periodo" });
    await periodo.getByRole("link", { name: "Todas" }).click();
    await expect(periodo.getByRole("link", { name: "Todas" })).toHaveAttribute(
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
    await page.getByRole("link", { name: "Todas las facturas" }).click();
    await expect(page.getByRole("heading", { name: "Facturas" })).toBeVisible();
  });

  test("filtra por forma de pago y anuladas, y exporta a Excel", async ({
    page,
  }) => {
    await ingresar(page, "admin");
    await page.goto("/panel/facturas?periodo=todas");
    const facturas = page.getByRole("link", { name: /^Factura 001-/ });

    await page
      .getByRole("navigation", { name: "Estado" })
      .getByRole("link", { name: "Anuladas" })
      .click();
    await expect(page).toHaveURL(/estado=anulada/);
    await expect(facturas.first()).toBeVisible();
    for (const etiqueta of await facturas.evaluateAll((l) =>
      l.map((e) => e.getAttribute("aria-label") ?? ""),
    ))
      expect(etiqueta).toMatch(/anulada$/);

    await page
      .getByRole("navigation", { name: "Pago" })
      .getByRole("link", { name: "Efectivo" })
      .click();
    await expect(page).toHaveURL(/pago=efectivo/);
    await expect(page).toHaveURL(/estado=anulada/);
    await page
      .getByRole("navigation", { name: "Pago" })
      .getByRole("link", { name: "Todos" })
      .click();
    await expect(page).not.toHaveURL(/pago=/);

    const descarga = page.waitForEvent("download");
    await page.getByRole("link", { name: "Exportar a Excel" }).click();
    const archivo = await descarga;
    expect(archivo.suggestedFilename()).toMatch(
      /^facturas-\d{4}-\d{2}-\d{2}-todas-anuladas\.xlsx$/,
    );
  });
});
