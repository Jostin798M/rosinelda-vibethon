import { expect, test } from "@playwright/test";
import { ingresar } from "./ayudas";

test.describe("acceso al panel", () => {
  test("sin sesión, el panel manda al login y luego vuelve a donde se pidió", async ({
    page,
  }) => {
    await page.goto("/panel/usuarios");
    await expect(page).toHaveURL(/\/ingresar\?desde=%2Fpanel%2Fusuarios/);
    await ingresar(page, "admin", page.url());
    await expect(page).toHaveURL(/\/panel\/usuarios$/);
    await expect(page.getByRole("heading", { name: "Usuarios" })).toBeVisible();
  });

  test("una contraseña incorrecta muestra un mensaje claro y no entra", async ({
    page,
  }) => {
    await page.goto("/ingresar");
    await page.getByLabel("Correo").fill("caja@rosinelda.test");
    await page.getByLabel("Contraseña", { exact: true }).fill("no-es-esta-123");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveText(
      /correo o la contraseña no son correctos/,
    );
    await expect(page).toHaveURL(/\/ingresar/);
  });

  test("el botón Mostrar deja ver la contraseña", async ({ page }) => {
    await page.goto("/ingresar");
    const campo = page.getByLabel("Contraseña", { exact: true });
    await expect(campo).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Mostrar" }).click();
    await expect(campo).toHaveAttribute("type", "text");
  });

  test("no redirige a otros sitios después de ingresar", async ({ page }) => {
    await ingresar(
      page,
      "cajero",
      "/ingresar?desde=https://sitio-malicioso.example",
    );
    await expect(page).toHaveURL(/localhost:3210\/panel$/);
  });

  test("el administrador ve la sección de usuarios", async ({ page }) => {
    await ingresar(page, "admin");
    await expect(
      page.getByRole("heading", { name: /Hola, Administración/ }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Usuarios" }).click();
    await expect(page.getByText("admin@rosinelda.test")).toBeVisible();
    await expect(page.getByText("caja@rosinelda.test")).toBeVisible();
  });

  test("el cajero no ve Usuarios en el menú y la URL directa da 403", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await expect(
      page.getByRole("heading", { name: /Hola, Caja/ }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Usuarios" })).toHaveCount(0);
    await page.goto("/panel/usuarios");
    await expect(
      page.getByRole("heading", { name: /solo para administración/ }),
    ).toBeVisible();
    await expect(page.getByText("admin@rosinelda.test")).toHaveCount(0);
  });

  test("con sesión abierta, el login manda directo al panel", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await page.goto("/ingresar");
    await expect(page).toHaveURL(/\/panel$/);
  });

  test("cerrar sesión impide volver al panel", async ({ page }) => {
    await ingresar(page, "cajero");
    await page.getByRole("button", { name: "Cerrar sesión" }).first().click();
    await expect(page).toHaveURL(/\/ingresar/);
    await page.goto("/panel");
    await expect(page).toHaveURL(/\/ingresar/);
  });
  test("se puede salir y volver a entrar varias veces sin que el botón se trabe", async ({
    page,
  }) => {
    await ingresar(page, "cajero");
    await page.getByRole("button", { name: "Cerrar sesión" }).first().click();
    await page.waitForURL(/\/ingresar/);

    const entrar = page.getByRole("button", { name: "Entrar" });
    await expect(entrar).toBeEnabled();
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue(
      "",
    );

    await ingresar(page, "admin");
    await expect(
      page.getByRole("heading", { name: /Hola, Administración/ }),
    ).toBeVisible();
    const salir = page.getByRole("button", { name: "Cerrar sesión" }).first();
    await expect(salir).toBeEnabled();
    await salir.click();
    await page.waitForURL(/\/ingresar/);
    await expect(entrar).toBeEnabled();
  });
});
