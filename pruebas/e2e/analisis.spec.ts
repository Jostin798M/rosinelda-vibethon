import { expect, test } from "@playwright/test";
import { ingresar } from "./ayudas";

test.describe("análisis del negocio", () => {
  test("administración entra desde el inicio y ve los siete puntos", async ({
    page,
  }) => {
    await ingresar(page, "admin");
    await page.goto("/panel");
    await page.getByRole("link", { name: /Dónde se pierde plata/ }).click();
    await expect(
      page.getByRole("heading", { name: "Análisis", level: 1 }),
    ).toBeVisible();
    for (const titulo of [
      "Comprar ahora",
      "Por qué se pierde",
      "Lo que se espera vender",
      "Dónde se va cada insumo",
      "Comprado de más",
      "Cuánto deja cada producto",
      "Cajas y personas",
    ])
      await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
  });

  test("una merma con motivo queda en el historial del insumo", async ({
    page,
  }) => {
    await ingresar(page, "admin");
    await page.goto("/panel/inventario/materia-prima");
    await page
      .getByRole("link", { name: /Café en grano/ })
      .first()
      .click();
    await page.getByRole("tab", { name: "Merma" }).click();
    await page.getByText("Consumo del personal", { exact: true }).click();
    await page.getByLabel("Cantidad").fill("18");
    await page.getByRole("button", { name: "Registrar merma" }).click();
    await expect(page.getByText("Merma registrada.")).toBeVisible();
    await expect(
      page.getByText("Merma · Consumo del personal").first(),
    ).toBeVisible();
  });

  test("el cajero no puede abrir el análisis", async ({ page }) => {
    await ingresar(page, "cajero");
    await page.goto("/panel");
    await expect(
      page.getByRole("link", { name: /Dónde se pierde plata/ }),
    ).toHaveCount(0);
    await page.goto("/panel/analisis");
    await expect(
      page.getByRole("heading", { name: /solo para administración/ }),
    ).toBeVisible();
    await expect(page.getByText("Comprar ahora")).toHaveCount(0);
  });
});
