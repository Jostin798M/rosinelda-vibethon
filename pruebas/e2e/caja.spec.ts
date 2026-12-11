import { expect, test } from "@playwright/test";
import { ingresar } from "./ayudas";

test.describe("caja", () => {
  test("venta rápida: rechazo con tarjeta, luego efectivo con vuelto y factura", async ({
    page,
  }, info) => {
    test.skip(
      info.project.name !== "computador",
      "Crea ventas: se prueba una vez.",
    );
    test.slow();
    await ingresar(page, "cajero");
    await page.goto("/panel/caja");
    await expect(
      page.getByRole("link", { name: "Venta rápida" }),
    ).toHaveAttribute("aria-current", "page");

    await page.getByLabel("Buscar producto").fill("copa tropical");
    const copa = page.getByRole("button", { name: "Agregar Copa Tropical" });
    await copa.click();
    await copa.click();
    const pedido = page.getByRole("complementary");
    await expect(pedido.getByText("Copa Tropical")).toBeVisible();
    // 2 × 4,75 = 9,50 + IVA 15 % = 10,93
    await expect(pedido.getByText("$10,93")).toBeVisible();
    await pedido.getByRole("button", { name: "Cobrar" }).click();

    const cobro = page.getByRole("dialog", { name: "Cobrar" });
    await cobro.getByRole("button", { name: "Tarjeta" }).click();
    await cobro.getByLabel("Número de tarjeta").fill("4000 0000 0000 0002");
    await cobro.getByLabel("Vence").fill("12/30");
    await cobro.getByLabel("CVV").fill("123");
    await cobro.getByRole("button", { name: /Cobrar \$/ }).click();
    await expect(cobro.getByRole("alert")).toContainText(
      "Fondos insuficientes",
    );

    await cobro.getByRole("button", { name: "Efectivo" }).click();
    await cobro.getByLabel("Recibido").fill("20");
    await expect(cobro.getByText("Vuelto: $9,07")).toBeVisible();
    await cobro.getByRole("button", { name: /Cobrar \$/ }).click();

    await page.waitForURL(/\/panel\/facturas\/\d+/);
    await expect(
      page.getByRole("status").getByText("Vuelto: $9,07"),
    ).toBeVisible();
    const factura = page.getByRole("article");
    await expect(factura.getByText("Consumidor final")).toBeVisible();
    await expect(factura.getByText(/001-001-\d{9}/)).toBeVisible();
    await expect(
      factura.getByRole("cell", { name: "Copa Tropical" }),
    ).toBeVisible();
    // Caja no anula: solo administración.
    await expect(
      page.getByRole("button", { name: "Anular factura" }),
    ).toHaveCount(0);
  });
});
