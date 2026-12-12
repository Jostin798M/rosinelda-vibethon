import { expect, test } from "@playwright/test";
import { entrarACaja, entrarACajaPropia, ingresar } from "./ayudas";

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
    await entrarACaja(page);
    await page.goto("/panel/caja");
    await expect(
      page.getByRole("link", { name: "Venta rápida" }),
    ).toHaveAttribute("aria-current", "page");

    await page.getByLabel("Buscar producto").fill("copa tropical");
    const copa = page.getByRole("button", { name: "Agregar Copa Tropical" });
    await copa.click();
    await copa.click();
    const pedido = page.getByRole("complementary", { name: "Pedido" });
    await expect(pedido.getByText("Copa Tropical")).toBeVisible();
    // El cliente no quiere crema: no se descuenta y sale en la factura.
    await pedido
      .getByRole("button", { name: "Quitar ingredientes de Copa Tropical" })
      .click();
    await pedido
      .getByRole("button", { name: "Crema chantilly", exact: true })
      .click();
    await pedido.getByRole("button", { name: "Listo" }).click();
    await expect(pedido.getByText("Sin crema chantilly")).toBeVisible();
    // 2 × 4,75 = 9,50 + IVA 15 % = 10,93
    await expect(
      pedido.getByRole("button", { name: "Cobrar $10,93" }),
    ).toBeVisible();
    await pedido.getByRole("button", { name: "Cobrar" }).click();

    const cobro = page.getByRole("dialog", { name: "Cobrar" });
    // Tarjeta: no se escribe ningún dato, se cobra en el datáfono.
    await cobro.getByRole("button", { name: "Tarjeta" }).click();
    await expect(cobro.getByLabel(/tarjeta/i)).toHaveCount(0);
    await cobro.getByRole("button", { name: "Sin fondos" }).click();
    await cobro.getByRole("button", { name: /Cobrar en el datáfono/ }).click();
    await expect(cobro.getByRole("alert")).toContainText(
      "Fondos insuficientes",
    );
    await expect(
      cobro.getByText("Rechazada.", { exact: false }),
    ).toBeAttached();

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
    await expect(
      page.getByText("Copa Tropical: sin crema chantilly"),
    ).toBeVisible();
    // Caja no anula: solo administración.
    await expect(
      page.getByRole("button", { name: "Anular factura" }),
    ).toHaveCount(0);
  });

  test("mesa: dos rondas con nota, quitar, cobrar con datos y anular", async ({
    page,
  }, info) => {
    test.skip(
      info.project.name !== "computador",
      "Crea ventas: se prueba una vez.",
    );
    test.slow();
    await ingresar(page, "admin");
    await entrarACajaPropia(page);
    await page.goto("/panel/caja/mesas");
    // La última mesa libre, para no depender de lo que dejaron otras pruebas.
    const libre = page.getByRole("link", { name: /: libre$/ }).last();
    const nombre = ((await libre.getAttribute("aria-label")) ?? "").replace(
      /: libre$/,
      "",
    );
    await libre.click();
    await expect(page.getByRole("heading", { name: nombre })).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Formas de atender" })
        .getByRole("link", { name: "Mesas", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    const panel = page.getByRole("complementary", { name: "Ronda y cuenta" });
    await page.getByLabel("Buscar producto").fill("copa mix");
    await page.getByRole("button", { name: "Agregar Copa Mix" }).click();
    await panel.getByRole("button", { name: "Nota para Copa Mix" }).click();
    await panel
      .getByRole("textbox", { name: "Nota para Copa Mix" })
      .fill("sin crema");
    await panel.getByRole("button", { name: /Enviar a la cuenta/ }).click();
    await expect(panel.getByText("Ronda agregada a la cuenta.")).toBeVisible();
    await expect(panel.getByText("sin crema")).toBeVisible();

    // Conos y sabores sueltos no están en el catálogo: van en «Armar helado».
    await page.getByLabel("Buscar producto").fill("helado de palo");
    await page.getByRole("button", { name: "Agregar Helado de palo" }).click();
    await panel.getByRole("button", { name: /Enviar a la cuenta/ }).click();
    await expect(panel.getByText(/^Ronda 2/)).toBeVisible();

    await page.goto("/panel/caja/mesas");
    const ocupada = page.getByRole("link", {
      name: new RegExp(`^${nombre}: ocupada, \\$6,3[23]$`),
    });
    await expect(ocupada).toBeVisible();
    await ocupada.click();

    await panel
      .getByRole("button", { name: "Quitar Helado de palo de la cuenta" })
      .click();
    await expect(panel.getByText(/^Ronda 2/)).toHaveCount(0);
    // Copa Mix $4,50 + IVA = $5,18
    await expect(panel.getByText("$5,18")).toBeVisible();

    await panel.getByRole("button", { name: "Cobrar cuenta" }).click();
    const cobro = page.getByRole("dialog", { name: "Cobrar" });
    // Transferencia sin la foto del comprobante: no deja cobrar.
    await cobro.getByRole("button", { name: "Transferencia" }).click();
    await cobro.getByRole("button", { name: /Cobrar \$/ }).click();
    await expect(cobro.getByText("Sube la foto del comprobante")).toBeVisible();
    // Se cobra con tarjeta (aprobada).
    await cobro.getByRole("button", { name: "Tarjeta" }).click();
    await cobro.getByLabel("Factura con datos").check();
    await cobro.getByLabel("Número de identificación").fill("1710034066");
    await cobro.getByLabel("Nombre o razón social").fill("Ana Pérez");
    await cobro.getByRole("button", { name: /Cobrar en el datáfono/ }).click();
    await expect(cobro.getByRole("alert")).toContainText("cédula no es válido");
    await cobro.getByLabel("Número de identificación").fill("1710034065");
    await cobro.getByRole("button", { name: /Cobrar en el datáfono/ }).click();

    await page.waitForURL(/\/panel\/facturas\/\d+/);
    const factura = page.getByRole("article");
    await expect(factura.getByText("Ana Pérez")).toBeVisible();
    await expect(factura.getByText(nombre, { exact: true })).toBeVisible();
    await expect(
      factura.getByText(/Datáfono, autorización \d{6}/),
    ).toBeVisible();

    await page.getByRole("button", { name: "Anular factura" }).click();
    await page.getByLabel("Motivo de la anulación").fill("Prueba automática");
    await page.getByRole("button", { name: "Anular", exact: true }).click();
    await expect(page.getByText("Anulada: Prueba automática")).toBeVisible();

    await page.goto("/panel/caja/mesas");
    await expect(
      page.getByRole("link", { name: `${nombre}: libre` }),
    ).toBeVisible();
  });

  test("mesas: cambio rápido de mesa y dividir una mesa de 8", async ({
    page,
  }, info) => {
    test.skip(
      info.project.name !== "computador",
      "Cambia mesas: se prueba una vez.",
    );
    test.slow();
    await ingresar(page, "admin");
    await entrarACajaPropia(page);

    // Dividir la Mesa 8 en dos de 4.
    await page.goto("/panel/caja/mesas");
    await page.getByRole("link", { name: "Organizar mesas" }).click();
    await page.getByRole("button", { name: "Dividir Mesa 8 en 2" }).click();
    await expect(page.getByText("dividida en Mesa 8A y Mesa 8B")).toBeVisible();
    await page.goto("/panel/caja/mesas");
    await expect(
      page.getByRole("link", { name: "Mesa 8A: libre" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Mesa 8: libre" })).toHaveCount(
      0,
    );

    // Pedir en la 8A y pasarse a la Mesa 6.
    await page.getByRole("link", { name: "Mesa 8A: libre" }).click();
    const panel = page.getByRole("complementary", { name: "Ronda y cuenta" });
    // Conos y sabores sueltos no están en el catálogo: van en «Armar helado».
    await page.getByLabel("Buscar producto").fill("helado de palo");
    await page.getByRole("button", { name: "Agregar Helado de palo" }).click();
    await panel.getByRole("button", { name: /Enviar a la cuenta/ }).click();
    await expect(panel.getByText("Ronda agregada a la cuenta.")).toBeVisible();
    await panel.getByRole("button", { name: "Cambiar de mesa" }).click();
    const dialogo = page.getByRole("dialog", { name: "¿A qué mesa se pasan?" });
    await dialogo.getByRole("button", { name: /^Mesa 6/ }).click();
    await page.waitForURL(/\/panel\/caja\/mesas\/\d+$/);
    await expect(page.getByRole("heading", { name: "Mesa 6" })).toBeVisible();
    await expect(panel.getByText("Helado de palo")).toBeVisible();

    // Con la cuenta en la 6, la 8 se puede volver a unir.
    await page.goto("/panel/caja/mesas/organizar");
    await page.getByRole("button", { name: "Unir Mesa 8" }).click();
    await page.goto("/panel/caja/mesas");
    await expect(
      page.getByRole("link", { name: "Mesa 8: libre" }),
    ).toBeVisible();

    // Dejar la Mesa 6 libre para las demás pruebas.
    await page.getByRole("link", { name: /^Mesa 6: ocupada/ }).click();
    await panel
      .getByRole("button", { name: "Quitar Helado de palo de la cuenta" })
      .click();
    await panel.getByRole("button", { name: "Liberar la mesa" }).click();
    await expect(
      page.getByRole("link", { name: "Mesa 6: libre" }),
    ).toBeVisible();
  });

  test("armar helado: cono con dos bolas y salsa, se cobra desglosado", async ({
    page,
  }, info) => {
    test.skip(
      info.project.name !== "computador",
      "Crea ventas: se prueba una vez.",
    );
    test.slow();
    await ingresar(page, "cajero");
    await entrarACaja(page);
    await page.goto("/panel/caja");

    await page.getByRole("button", { name: /^Armar helado/ }).click();
    const armador = page.getByRole("dialog", { name: "Armar helado" });
    await armador.getByRole("button", { name: /^Cono/ }).click();
    await armador.getByRole("button", { name: "Bola de fresa" }).click();
    await armador.getByRole("button", { name: /^Bola de chocolate/ }).click();
    await armador.getByRole("button", { name: "Siguiente: encima" }).click();
    await armador.getByRole("button", { name: /^Salsa de mora/ }).click();
    await armador.getByRole("button", { name: "Siguiente: revisar" }).click();
    await expect(
      armador.getByRole("img", {
        name: /Helado: Cono, bola de fresa, bola de chocolate, Salsa de mora/,
      }),
    ).toBeVisible();
    // 0,25 + 2 × 1,00 + 0,30 = 2,55 antes de IVA
    await armador
      .getByRole("button", { name: "Agregar al pedido · $2,55" })
      .click();

    const pedido = page.getByRole("complementary", { name: "Pedido" });
    await expect(pedido.getByText("Helado armado")).toBeVisible();
    await expect(
      pedido.getByText(
        "Cono · Bola de fresa · Bola de chocolate · Salsa de mora",
      ),
    ).toBeVisible();
    await pedido
      .getByRole("button", { name: "Nota para helado armado 1" })
      .click();
    await pedido
      .getByRole("textbox", { name: "Nota para helado armado 1" })
      .fill("sin salsa encima");
    await pedido
      .getByRole("button", { name: "Nota para todo el pedido" })
      .click();
    await pedido
      .getByRole("textbox", { name: "Nota para todo el pedido" })
      .fill("para llevar");
    await pedido.getByRole("button", { name: "Cobrar" }).click();
    const cobro = page.getByRole("dialog", { name: "Cobrar" });
    await cobro.getByRole("button", { name: "Efectivo" }).click();
    await cobro.getByLabel("Recibido").fill("5");
    await cobro.getByRole("button", { name: /Cobrar \$/ }).click();

    await page.waitForURL(/\/panel\/facturas\/\d+/);
    const factura = page.getByRole("article");
    await expect(
      factura.getByText(
        "Helado (Cono, Bola de fresa, Bola de chocolate, Salsa de mora): sin salsa encima",
      ),
    ).toBeVisible();
    await expect(factura.getByText("Pedido: para llevar")).toBeVisible();
    for (const nombre of [
      "Cono",
      "Bola de fresa",
      "Bola de chocolate",
      "Salsa de mora",
    ]) {
      await expect(
        factura.getByRole("cell", { name: nombre, exact: true }),
      ).toBeVisible();
    }
  });
});
