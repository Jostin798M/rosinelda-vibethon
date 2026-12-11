import { expect, test } from "@playwright/test";
import { ingresar, irA } from "./ayudas";

test.describe("usuarios", () => {
  test("el admin agrega una cajera con su dibujo, ella entra y luego se desactiva", async ({
    browser,
    page,
  }, info) => {
    test.slow();
    const sello = `${info.project.name}-${Date.now()}`;
    const correo = `cajera-${sello}@rosinelda.test`;
    const nombre = `Sofía Prueba ${sello.slice(-5)}`;

    await ingresar(page, "admin");
    await irA(page, "Usuarios");
    await page.getByRole("button", { name: "Agregar usuario" }).click();
    const dialogo = page.getByRole("dialog", { name: "Agregar usuario" });
    await dialogo.getByLabel("Cupcake").check({ force: true });
    await dialogo.getByLabel("Nombre y apellido").fill(nombre);
    await dialogo.getByLabel("Correo").fill(correo);
    // Contraseña corta: lo frena antes de crear.
    await dialogo.getByLabel("Contraseña", { exact: true }).fill("corta");
    await dialogo.getByRole("button", { name: "Agregar usuario" }).click();
    await expect(
      dialogo.getByText("La contraseña lleva al menos 10 caracteres."),
    ).toBeVisible();
    await dialogo
      .getByLabel("Contraseña", { exact: true })
      .fill("Sofia-Rosinelda-2026");
    await dialogo.getByRole("button", { name: "Agregar usuario" }).click();
    await expect(page.getByText(`${nombre} ya puede entrar`)).toBeVisible();
    const tarjeta = page.getByRole("listitem", { name: new RegExp(nombre) });
    await expect(tarjeta).toContainText("Caja");
    await expect(tarjeta).toContainText(correo);

    // Ella entra con su cuenta.
    const otra = await browser.newContext();
    const suya = await otra.newPage();
    await suya.goto("/ingresar");
    await suya.getByLabel("Correo").fill(correo);
    await suya
      .getByLabel("Contraseña", { exact: true })
      .fill("Sofia-Rosinelda-2026");
    await suya.getByRole("button", { name: "Entrar" }).click();
    await expect(
      suya.getByRole("heading", { name: /Hola, Sofía/ }),
    ).toBeVisible();

    // Editar el nombre.
    await tarjeta.getByRole("button", { name: `Editar a ${nombre}` }).click();
    const editar = page.getByRole("dialog", { name: `Editar a ${nombre}` });
    await editar.getByLabel("Nombre y apellido").fill(`${nombre} B`);
    await editar.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();

    // Desactivarla: su sesión se cierra y ya no puede entrar.
    const nueva = page.getByRole("listitem", {
      name: new RegExp(`${nombre} B`),
    });
    await nueva.getByRole("button", { name: /^Desactivar/ }).click();
    await expect(page.getByText("Usuario desactivado.")).toBeVisible();
    await expect(nueva).toContainText("Desactivado");
    await suya.goto("/panel");
    await expect(suya).toHaveURL(/\/ingresar/);
    await otra.close();
  });

  test("el admin no puede desactivarse ni cambiarse el rol", async ({
    page,
  }) => {
    await ingresar(page, "admin");
    await irA(page, "Usuarios");
    const yo = page.getByRole("listitem", {
      name: /^Administración Rosinelda,/,
    });
    await expect(yo).toContainText("(tú)");
    await expect(yo.getByRole("button", { name: /^Desactivar/ })).toHaveCount(
      0,
    );
    await yo.getByRole("button", { name: /^Editar a/ }).click();
    await expect(
      page.getByText("No puedes cambiar tu propio rol."),
    ).toBeVisible();
  });
});
