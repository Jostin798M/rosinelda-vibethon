import { expect, test } from "@playwright/test";
import { ingresar } from "./ayudas";

test.describe("inventario", () => {
  test("el administrador crea un insumo, registra un ingreso y un conteo físico", async ({
    page,
  }, info) => {
    const nombre = `Prueba ${info.project.name} ${Date.now()}`;
    await ingresar(page, "admin");
    await page.getByRole("link", { name: "Inventario" }).click();
    await page.getByRole("link", { name: "Nuevo insumo" }).click();

    await page.getByLabel("Nombre").fill(nombre);
    await page.getByLabel("Unidad").selectOption("ml");
    await page.getByLabel("Stock inicial").fill("1500");
    await page.getByLabel("Stock mínimo").fill("500");
    await page.getByRole("button", { name: "Crear insumo" }).click();

    await expect(page.getByRole("heading", { name: nombre })).toBeVisible();
    await expect(page.getByText("1,5 L").first()).toBeVisible();

    await page.getByLabel("Cantidad que llegó").fill("2500");
    await page.getByRole("button", { name: "Registrar ingreso" }).click();
    await expect(page.getByText("Ingreso registrado.")).toBeVisible();
    await expect(page.getByText("4 L").first()).toBeVisible();

    // Sin motivo: mensaje en español junto al campo.
    await page.getByLabel("Stock contado").fill("3800");
    await page.getByRole("button", { name: "Registrar ajuste" }).click();
    await expect(page.getByText("Escribe el motivo del ajuste.")).toBeVisible();

    await page.getByLabel("Motivo").fill("Se derramó un poco");
    await page.getByRole("button", { name: "Registrar ajuste" }).click();
    await expect(page.getByText("Ajuste registrado.")).toBeVisible();
    await expect(page.getByText("−200 ml")).toBeVisible();
    await expect(page.getByText(/Se derramó un poco/)).toBeVisible();
  });

  test("no permite dos insumos con el mismo nombre", async ({ page }) => {
    await ingresar(page, "admin");
    await page.goto("/panel/inventario/nuevo");
    await page.getByLabel("Nombre").fill("Leche");
    await page.getByRole("button", { name: "Crear insumo" }).click();
    await expect(
      page.getByText("Ya existe un insumo llamado «Leche»."),
    ).toBeVisible();
  });

  test("el filtro muestra solo lo que está bajo el mínimo", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await page.getByRole("link", { name: "Inventario" }).click();
    await page.getByRole("button", { name: /Bajo el mínimo/ }).click();
    const filas = page.getByRole("main").getByRole("listitem");
    await expect(filas.first()).toBeVisible();
    for (const fila of await filas.all())
      await expect(fila).toContainText("Bajo el mínimo");
  });

  test("el cajero consulta pero no modifica", async ({ page }) => {
    await ingresar(page, "cajero");
    await page.getByRole("link", { name: "Inventario" }).click();
    await expect(page.getByRole("link", { name: "Nuevo insumo" })).toHaveCount(
      0,
    );
    await page.getByRole("link", { name: /Leche/ }).first().click();
    await expect(
      page.getByRole("heading", { name: "Historial" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Registrar ingreso" }),
    ).toHaveCount(0);
    await page.goto("/panel/inventario/nuevo");
    await expect(
      page.getByRole("heading", { name: /solo para administración/ }),
    ).toBeVisible();
  });
});
