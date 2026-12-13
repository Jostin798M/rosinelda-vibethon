import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { entrarACaja, ingresar } from "./ayudas";

/**
 * Accesibilidad automática (WCAG 2.2 A y AA) con axe en las pantallas
 * clave, en celular y computador, con el tema claro y el oscuro.
 * axe no reemplaza probar con lector de pantalla, pero atrapa lo que más
 * se rompe: contraste, nombres de botones, etiquetas y roles.
 */
const NORMAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function revisar(page: Page, pantalla: string) {
  // Que terminen las animaciones de entrada antes de medir el contraste.
  // (networkidle no sirve: los videos y el servidor de desarrollo no paran.)
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForLoadState("load");
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page })
    .withTags(NORMAS)
    .analyze();
  const resumen = violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(" "))
        .join("\n  ")}`,
  );
  // Suave: se ven los problemas de todas las pantallas en una corrida.
  expect.soft(resumen, `Problemas de accesibilidad en ${pantalla}`).toEqual([]);
}

for (const tema of ["claro", "oscuro"] as const) {
  test.describe(`accesibilidad, tema ${tema}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem("tema", t);
        sessionStorage.setItem("sin-telon", "1");
      }, tema);
    });

    test("sitio: portada, carta y legales", async ({ page }) => {
      for (const ruta of ["/", "/carta", "/privacidad"]) {
        await page.goto(ruta);
        await revisar(page, ruta);
      }
    });

    test("ingreso al panel", async ({ page }) => {
      await page.goto("/ingresar");
      await revisar(page, "/ingresar");
    });

    test("caja, cobro y factura", async ({ page }) => {
      test.slow();
      await ingresar(page, "cajero");
      await entrarACaja(page);
      await page.goto("/panel/caja");
      await revisar(page, "caja");

      // En celular el pedido va en una hoja aparte: el cobro se revisa
      // en computador, donde la caja se usa de verdad.
      if (test.info().project.name === "computador") {
        await page.getByLabel("Buscar producto").fill("copa tropical");
        await page
          .getByRole("button", { name: "Agregar Copa Tropical" })
          .click();
        await page
          .getByRole("complementary", { name: "Pedido" })
          .getByRole("button", { name: /^Cobrar/ })
          .click();
        await expect(
          page.getByRole("dialog", { name: "Cobrar" }),
        ).toBeVisible();
        await revisar(page, "diálogo de cobro");
      }

      await page.goto("/panel/facturas");
      await revisar(page, "facturas");
      const enlace = page.getByRole("link", { name: /^Factura 001-/ }).first();
      await page.goto((await enlace.getAttribute("href")) ?? "/panel/facturas");
      await expect(page.getByRole("article")).toBeVisible();
      await revisar(page, "detalle de factura");
    });

    test("administración: informe, inventario y análisis", async ({ page }) => {
      test.slow();
      await ingresar(page, "admin");
      for (const ruta of [
        "/panel/informe",
        "/panel/inventario",
        "/panel/analisis",
      ]) {
        await page.goto(ruta);
        await revisar(page, ruta);
      }
    });
  });
}
