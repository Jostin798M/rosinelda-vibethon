import { expect, test } from "@playwright/test";
import { elegir, entrarACaja, ingresar, irA, pasarmeACaja } from "./ayudas";

test.describe("cuadre de caja", () => {
  test("se cambia de caja llevando efectivo, cuenta y cierra; queda en el historial", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "computador", "Abre y cierra cajas");
    test.slow();
    // Luis: las demás pruebas de caja usan a Mayra en la Caja 1.
    await ingresar(page, "cajero2");
    await entrarACaja(page, "Caja 1");
    await expect(page.getByText("Estás en Caja 1")).toBeAttached();

    // Se pasa a la Caja 2 (la abre con $10 si está cerrada).
    await pasarmeACaja(page, "Caja 2", "10");
    await expect(page.getByText("Estás en Caja 2")).toBeAttached();

    // Lleva $4 a la Caja 1.
    await page.getByRole("button", { name: "Efectivo" }).click();
    const efectivo = page.getByRole("dialog", { name: "Efectivo de Caja 2" });
    await efectivo.getByText("Llevar a otra caja").click();
    await elegir(efectivo, "¿A qué caja?", /^Caja 1/);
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
    const descuadre = await nota.isVisible();
    if (descuadre) await nota.fill("Prueba de cierre");
    await cuadre.getByRole("button", { name: "Cerrar Caja 2" }).click();

    await expect(page.getByText("Caja 2 quedó cerrada.")).toBeVisible();
    await expect(page.getByText("Traslado a Caja 1").first()).toBeVisible();
    await expect(page.getByText("Billete de $5")).toBeVisible();

    // En el historial.
    await irA(page, "Cierres de caja");
    await expect(
      page.getByRole("link", { name: /^Caja 2, / }).first(),
    ).toBeVisible();

    // Caja no ve avisos; administración recibe el del descuadre.
    await expect(page.getByRole("button", { name: /^Avisos/ })).toHaveCount(0);
    if (descuadre) {
      const admin = await browser.newPage({
        viewport: { width: 1280, height: 860 },
      });
      await ingresar(admin, "admin");
      const campana = admin.getByRole("button", {
        name: /^Avisos: \d+ sin ver/,
      });
      await campana.click();
      const lista = admin.getByRole("region", { name: "Avisos" });
      const delCierre = lista
        .getByRole("listitem")
        .filter({ hasText: "Prueba de cierre" })
        .first();
      await expect(delCierre).toContainText(
        /^.*Caja 2 cerró con \$[\d,]+ de (menos|más)/,
      );
      await delCierre.getByRole("link", { name: "Revisar" }).click();
      await expect(
        admin.getByRole("heading", { name: /Caja 2/ }).first(),
      ).toBeVisible();
      // Visto bueno: si faltó, se propone descontárselo a Luis.
      await expect(
        admin.getByRole("heading", { name: "¿Das el visto bueno?" }),
      ).toBeVisible();
      await admin
        .getByRole("button", { name: "Dar visto bueno", exact: true })
        .click();
      await expect(admin.getByText("Con visto bueno").first()).toBeVisible();
      await expect(
        admin.getByRole("heading", { name: "¿Das el visto bueno?" }),
      ).toHaveCount(0);
      // Ya no queda en la campana.
      const enlace = new URL(admin.url()).pathname;
      await admin.reload();
      await admin.getByRole("button", { name: /^Avisos/ }).click();
      await expect(
        admin
          .getByRole("region", { name: "Avisos" })
          .locator(`a[href="${enlace}"]`),
      ).toHaveCount(0);
      await admin.close();
    }

    // Esta pestaña ya no tiene caja abierta: caja pide elegir.
    await page.goto("/panel/caja");
    await expect(
      page.getByRole("heading", { name: "¿En qué caja estás?" }),
    ).toBeVisible();
  });
});
