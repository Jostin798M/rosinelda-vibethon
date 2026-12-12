import { expect, test } from "@playwright/test";
import { entrarACaja, ingresar } from "./ayudas";

test.describe("búsquedas por sección", () => {
  test("caja: los sabores y toppings sueltos no salen al buscar; se ofrece Armar helado", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await entrarACaja(page, "Caja 1");
    await page.getByLabel("Buscar producto").fill("mora");
    await expect(
      page.getByText(/se eligen? dentro de «Armar helado»/),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^Agregar Bola de mora/ }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^Armar helado/ }),
    ).toBeVisible();
    // Lo que sí es producto suelto sigue saliendo.
    await expect(
      page.getByRole("button", { name: /^Agregar Jugo de mora/ }),
    ).toBeVisible();
  });

  test("inventario: cada pestaña busca lo suyo y administración puede seguir la búsqueda en la otra", async ({
    page,
  }) => {
    await ingresar(page, "admin");
    await page.goto("/panel/inventario");
    await page.getByLabel("Buscar producto").fill("almíbar");
    const ir = page.getByRole("link", { name: "Buscar en Materia prima" });
    await expect(ir).toBeVisible();
    await ir.click();
    await expect(page).toHaveURL(/materia-prima\?q=/);
    await expect(page.getByLabel("Buscar insumo")).toHaveValue("almíbar");
    await expect(page.getByText("Durazno en almíbar").first()).toBeVisible();

    await page.getByLabel("Buscar insumo").fill("Copa Mix");
    await page.getByRole("link", { name: "Buscar en Productos" }).click();
    await expect(page.getByLabel("Buscar producto")).toHaveValue("Copa Mix");
  });

  test("inventario: caja no recibe sugerencias de materia prima", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await page.goto("/panel/inventario");
    await page.getByLabel("Buscar producto").fill("almíbar");
    await expect(
      page.getByText("No hay productos con esa búsqueda o filtro."),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Buscar en Materia prima" }),
    ).toHaveCount(0);
  });
});
