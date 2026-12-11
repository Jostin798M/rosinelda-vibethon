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
    const iva = page.getByLabel("IVA");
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
    await expect(page.getByLabel("IVA")).toHaveValue("12");

    // Se deja como estaba para las demás pruebas.
    await page.getByLabel("IVA").fill("15");
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Ajustes guardados" }),
    ).toBeVisible();
  });

  test("el cajero no ve Ajustes y la URL directa da 403", async ({ page }) => {
    await ingresar(page, "cajero");
    await abrirMenu(page);
    await expect(page.getByRole("link", { name: "Ajustes" })).toHaveCount(0);
    await page.goto("/panel/ajustes");
    await expect(
      page.getByRole("heading", { name: /solo para administración/ }),
    ).toBeVisible();
    await expect(page.getByLabel("IVA")).toHaveCount(0);
  });
});
