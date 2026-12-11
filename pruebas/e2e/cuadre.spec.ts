import { expect, test } from "@playwright/test";
import { entrarACaja, ingresar, irA } from "./ayudas";

test.describe("cuadre de caja", () => {
  test("se cambia de caja llevando efectivo, cuenta y cierra; queda en el historial", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "computador", "Abre y cierra cajas");
    test.slow();
    // Luis: las demás pruebas de caja usan a Mayra en la Caja 1.
    await ingresar(page, "cajero2");
    await entrarACaja(page, "Caja 1");
    await expect(page.getByText("Estás en Caja 1")).toBeAttached();

    // Se pasa a la Caja 2 (la abre con $10 si está cerrada).
    await page.getByRole("button", { name: "Cambiar de caja" }).click();
    const cambiar = page.getByRole("dialog", { name: "¿A qué caja te pasas?" });
    const estoy = cambiar.getByRole("button", { name: "Estoy en Caja 2" });
    const abrir = cambiar.getByRole("button", { name: "Abrir Caja 2" });
    await expect(estoy.or(abrir)).toBeVisible();
    if (await abrir.isVisible()) {
      await abrir.click();
      await cambiar.getByLabel("Fondo para dar vuelto").fill("10");
      await cambiar.getByRole("button", { name: "Abrir Caja 2" }).click();
    } else {
      await estoy.click();
    }
    await expect(page.getByText("Estás en Caja 2")).toBeAttached();

    // Lleva $4 a la Caja 1.
    await page.getByRole("button", { name: "Efectivo" }).click();
    const efectivo = page.getByRole("dialog", { name: "Efectivo de Caja 2" });
    await efectivo.getByText("Llevar a otra caja").click();
    await efectivo.getByLabel("¿A qué caja?").selectOption({ label: "Caja 1" });
    await efectivo.getByLabel("Monto").fill("1");
    await efectivo.getByRole("button", { name: "Llevar el efectivo" }).click();
    await expect(
      efectivo.getByText("Efectivo llevado a Caja 1."),
    ).toBeVisible();
    await expect(efectivo.getByText("Traslado a Caja 1").first()).toBeVisible();
    await efectivo.getByRole("button", { name: "Cerrar" }).click();

    // Cierra contando un billete de $5.
    await page.getByRole("link", { name: "Cerrar caja" }).click();
    await expect(
      page.getByRole("heading", { name: "Cerrar Caja 2" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Uno más: Billetes de $5", exact: true })
      .click();
    const cuadre = page.getByRole("complementary", { name: "Cuadre" });
    await expect(cuadre.getByText("$5,00")).toBeVisible();
    await cuadre
      .getByRole("button", { name: "Ya conté: ver el cuadre" })
      .click();
    await expect(cuadre.getByText("Debería haber")).toBeVisible();
    const nota = cuadre.getByLabel("¿Qué pasó?");
    if (await nota.isVisible()) await nota.fill("Prueba de cierre");
    await cuadre.getByRole("button", { name: "Cerrar Caja 2" }).click();

    await expect(page.getByText("Caja 2 quedó cerrada.")).toBeVisible();
    await expect(page.getByText("Traslado a Caja 1").first()).toBeVisible();
    await expect(page.getByText("Billete de $5")).toBeVisible();

    // En el historial.
    await irA(page, "Cierres de caja");
    await expect(
      page.getByRole("link", { name: /^Caja 2, / }).first(),
    ).toBeVisible();

    // Esta pestaña ya no tiene caja abierta: caja pide elegir.
    await page.goto("/panel/caja");
    await expect(
      page.getByRole("heading", { name: "¿En qué caja estás?" }),
    ).toBeVisible();
  });
});
