import { expect, test } from "@playwright/test";
import { entrarACaja, ingresar } from "./ayudas";

test.describe("intercambio de caja", () => {
  test("dos cajeros se cambian de caja y uno se lleva efectivo @al-final", async ({
    browser,
  }, info) => {
    // Mueve a Mayra de caja: corre al final, cuando ya no cobra nadie.
    test.skip(info.project.name !== "al-final", "Cambia cajeros de caja");
    test.slow();
    const mayra = await browser.newPage();
    const luis = await browser.newPage();
    await ingresar(mayra, "cajero");
    await entrarACaja(mayra, "Caja 1");
    await ingresar(luis, "cajero2");
    await entrarACaja(luis, "Caja 2");

    await mayra.reload();
    await mayra.getByRole("button", { name: "Intercambiar" }).click();
    const dialogo = mayra.getByRole("dialog", { name: "Intercambiar de caja" });
    await expect(dialogo.getByText("Luis Cevallos")).toBeVisible();
    await expect(dialogo.getByText("Mayra Andrade")).toBeVisible();
    await dialogo.getByLabel("Tú llevas a Caja 2").fill("1");
    await dialogo
      .getByRole("button", { name: "Intercambiar con Luis" })
      .click();
    await expect(dialogo).toBeHidden();
    await expect(
      mayra.getByText("Estás en Caja 2", { exact: true }),
    ).toBeAttached();

    await luis.reload();
    await expect(
      luis.getByText("Estás en Caja 1", { exact: true }),
    ).toBeAttached();

    // El cierre de la Caja 1 dice quién atendió y el traslado.
    await luis.goto("/panel/cierres");
    await luis
      .getByRole("link", { name: /^Caja 1, .*Abierta$/ })
      .first()
      .click();
    await expect(
      luis
        .getByText(/Luis Cevallos entra por intercambio con Mayra Andrade/)
        .first(),
    ).toBeVisible();
    await expect(
      luis
        .getByText(/Traslado a Caja 2: intercambio, Mayra Andrade se lo lleva/)
        .first(),
    ).toBeVisible();
  });
});
