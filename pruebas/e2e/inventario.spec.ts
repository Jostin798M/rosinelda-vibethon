import { expect, test } from "@playwright/test";
import { elegir, ingresar, irA } from "./ayudas";

test.describe("inventario: materia prima (administración)", () => {
  test("crea un insumo con tipo y capacidad, registra un ingreso y un conteo físico", async ({
    page,
  }, info) => {
    // Siete envíos seguidos: con el servidor de desarrollo y las demás
    // pruebas en paralelo, pasa de los 30 s por defecto.
    test.slow();
    const nombre = `Prueba ${info.project.name} ${Date.now()}`;
    await ingresar(page, "admin");
    await irA(page, "Bodega");
    await page.getByRole("link", { name: /^Inventario/ }).click();
    await page.getByRole("button", { name: "Nuevo insumo" }).click();
    await expect(
      page.getByRole("dialog", { name: "Nuevo insumo" }),
    ).toBeVisible();

    await page.getByLabel("Nombre").fill(nombre);
    await page.getByText("Por volumen", { exact: true }).click();
    await page.getByLabel("Cantidad que tienes ahora").fill("1500");
    await page.getByLabel("Avisarme cuando quede menos de").fill("500");
    await page.getByLabel("Lo que cabe en la bodega (opcional)").fill("400");
    await page
      .getByRole("dialog")
      .getByText("Lácteos y cremas", { exact: true })
      .click();
    await page.getByRole("button", { name: "Crear insumo" }).click();
    await expect(
      page.getByText(
        "La capacidad de bodega no puede ser menor que el stock mínimo.",
      ),
    ).toBeVisible();

    await page.getByLabel("Lo que cabe en la bodega (opcional)").fill("5000");
    await page.getByRole("button", { name: "Crear insumo" }).click();

    await expect(page.getByRole("heading", { name: nombre })).toBeVisible();
    await expect(
      page.getByRole("main").locator("header").getByText("Lácteos y cremas"),
    ).toBeVisible();
    await expect(page.getByText("de 5 L").first()).toBeVisible();

    await page.getByLabel("Cantidad que llegó").fill("2500");
    await page.getByRole("button", { name: "Registrar ingreso" }).click();
    await expect(page.getByText("Ingreso registrado.")).toBeVisible();
    await expect(page.getByText("4 L").first()).toBeVisible();

    await page.getByRole("tab", { name: "Conteo" }).click();
    await page.getByLabel("Stock contado").fill("3800");
    await page.getByRole("button", { name: "Registrar ajuste" }).click();
    await expect(page.getByText("Escribe el motivo del ajuste.")).toBeVisible();

    await page.getByLabel("Motivo").fill("Se derramó un poco");
    await page.getByRole("button", { name: "Registrar ajuste" }).click();
    await expect(page.getByText("Ajuste registrado.")).toBeVisible();
    await expect(page.getByText("−200 ml")).toBeVisible();
  });

  test("crea un producto con su receta desde la ventana de Productos", async ({
    page,
  }, info) => {
    test.slow();
    const nombre = `Copa prueba ${info.project.name} ${Date.now()}`;
    await ingresar(page, "admin");
    await irA(page, "Bodega");
    await page.getByRole("button", { name: "Nuevo producto" }).click();
    const ventana = page.getByRole("dialog", { name: "Nuevo producto" });
    await ventana.getByLabel("Nombre").fill(nombre);
    await ventana.getByText("Copas y helados", { exact: true }).click();
    await ventana.getByLabel("Precio").fill("3,50");
    await ventana.getByRole("button", { name: "Crear producto" }).click();
    await expect(
      ventana.getByText(
        "Agrega al menos un insumo, para descontarlo al vender.",
      ),
    ).toBeVisible();

    await ventana.getByRole("button", { name: "+ Agregar insumo" }).click();
    await elegir(ventana, "Insumo 1", "Leche");
    await ventana.getByLabel("Cantidad 1").fill("120");
    await ventana.getByRole("button", { name: "Crear producto" }).click();
    await expect(page.getByRole("heading", { name: nombre })).toBeVisible();
    await expect(page.getByText("Copas y helados").first()).toBeVisible();
    await expect(
      page.getByRole("definition").filter({ hasText: /^\$3,50$/ }),
    ).toBeVisible();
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

  test("la bodega se agrupa por tipo y filtra lo que está bajo el mínimo", async ({
    page,
  }) => {
    await ingresar(page, "admin");
    await irA(page, "Bodega");
    await page.getByRole("link", { name: /^Inventario/ }).click();
    for (const tipo of ["Helados", "Frutas", "Conos y empaques"]) {
      await expect(page.getByRole("heading", { name: tipo })).toBeVisible();
    }
    await expect(page.getByText(/de 3,5 kg/).first()).toBeVisible(); // stock contra capacidad

    await page.getByRole("button", { name: /^Reponer \d/ }).click();
    const tarjetas = page.locator("main section[aria-labelledby^='tipo-'] li");
    await expect(tarjetas.first()).toBeVisible();
    for (const t of await tarjetas.all())
      await expect(t).toContainText("Reponer");
  });
});

test.describe("inventario: productos (todos los roles)", () => {
  test("el cajero ve qué productos hay, sin la materia prima", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await irA(page, "Bodega");
    await expect(
      page.getByText("Qué se puede ofrecer ahora y qué está agotado."),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /^Inventario/ })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: "Nuevo insumo" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Nuevo producto" }),
    ).toHaveCount(0);
    await expect(page.getByText("Copa Rosinelda")).toBeVisible();
    await expect(
      page.getByText(/\d+ porciones|Quedan \d|Agotado/).first(),
    ).toBeVisible();

    for (const ruta of [
      "/panel/inventario/materia-prima",
      "/panel/inventario/nuevo",
    ]) {
      await page.goto(ruta);
      await expect(
        page.getByRole("heading", { name: /solo para administración/ }),
      ).toBeVisible();
    }
  });

  test("se filtra por categoría y por estado", async ({ page }) => {
    await ingresar(page, "cajero");
    await page.goto("/panel/inventario");
    await page.getByRole("button", { name: "Cafetería" }).click();
    const tarjetas = page.getByRole("main").getByRole("listitem");
    await expect(tarjetas.first()).toBeVisible();
    for (const t of await tarjetas.all())
      await expect(t).toContainText("Cafetería");

    await page.getByRole("button", { name: "Todo", exact: true }).click();
    await page.getByRole("button", { name: /^Por agotarse/ }).click();
    for (const t of await tarjetas.all())
      await expect(t).toContainText(/Por agotarse/);
  });

  test("busca sin tildes ni mayúsculas", async ({ page }) => {
    await ingresar(page, "cajero");
    await page.goto("/panel/inventario");
    await page.getByLabel("Buscar producto").fill("TROPICAL copa");
    const tarjetas = page.getByRole("main").getByRole("listitem");
    await expect(tarjetas).toHaveCount(1);
    await expect(tarjetas.first()).toContainText("Copa Tropical");
  });

  test("el cajero ve la ficha del producto sin cantidades de bodega ni edición", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await page.goto("/panel/inventario");
    await page.getByRole("link", { name: /Copa Tropical/ }).click();
    await expect(
      page.getByRole("heading", { name: "Copa Tropical" }),
    ).toBeVisible();
    await expect(page.getByText(/porciones? disponibles?/i)).toBeVisible();
    await expect(page.getByText(/alcanza para \d+/).first()).toBeVisible();
    await expect(page.getByText(/por porción/)).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Editar producto" }),
    ).toHaveCount(0);
  });
});

test.describe("inventario: editar producto (administración)", () => {
  test("valida la receta y guarda el precio", async ({ page }, info) => {
    // Cambia datos compartidos: solo en un proyecto para no pisarse.
    test.skip(info.project.name !== "computador", "datos compartidos");
    await ingresar(page, "admin");
    await page.goto("/panel/inventario");
    await page.getByRole("link", { name: /Copa Mix/ }).click();
    await expect(page.getByText(/por porción · hay/).first()).toBeVisible();
    await page.getByRole("button", { name: "Editar producto" }).click();

    const original = await page.getByLabel("Precio").inputValue();
    await page.getByLabel("Precio").fill("abc");
    await page.getByRole("button", { name: "Guardar producto" }).click();
    await expect(
      page.getByText("Escribe el precio en dólares, por ejemplo 3,50."),
    ).toBeVisible();

    await page.getByLabel("Precio").fill("9,99");
    await page.getByRole("button", { name: "Guardar producto" }).click();
    await expect(page.getByText("Producto guardado.")).toBeVisible();
    await expect(
      page.getByRole("definition").filter({ hasText: "$9,99" }),
    ).toBeVisible();

    await page.getByLabel("Precio").fill(original);
    await page.getByRole("button", { name: "Guardar producto" }).click();
    await expect(page.getByText("Producto guardado.")).toBeVisible();
  });
});
