import { expect, test } from "@playwright/test";
import { entrarACaja, ingresar } from "./ayudas";

test.describe("cambio de caja", () => {
  test("una persona por caja; dos cajeros se intercambian, cada uno con su cajón @al-final", async ({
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

    // Ya no hay «Estoy en»: una caja en uso no se puede elegir.
    await mayra.reload();
    await mayra.getByRole("button", { name: "Cambiarme de caja" }).click();
    const dialogo = mayra.getByRole("dialog", { name: "Cambiarme de caja" });
    await dialogo
      .getByRole("radio", { name: /^Caja 2 / })
      .check({ force: true });
    await expect(dialogo.getByText("La usa Luis")).toBeVisible();
    await expect(
      dialogo.getByText("Luis pasa a Caja 1 con su propio cajón."),
    ).toBeVisible();
    await dialogo.getByRole("button", { name: "Cambiarme con Luis" }).click();
    await expect(dialogo).toBeHidden();
    await expect(
      mayra.getByText("Estás en Caja 2", { exact: true }),
    ).toBeAttached();

    await luis.goto("/panel/caja");
    await expect(
      luis.getByText("Estás en Caja 1", { exact: true }),
    ).toBeAttached();

    // Lo que hay en una caja abierta solo lo ve administración.
    await luis.goto("/panel/cierres");
    await luis
      .getByRole("link", { name: /^Caja 1, .*Abierta$/ })
      .first()
      .click();
    await expect(luis.getByText(/solo lo ve\s+administración/)).toBeVisible();

    // De vuelta, cada uno a su caja.
    await mayra.reload();
    await mayra.getByRole("button", { name: "Cambiarme de caja" }).click();
    await dialogo
      .getByRole("radio", { name: /^Caja 1 / })
      .check({ force: true });
    await dialogo.getByRole("button", { name: "Cambiarme con Luis" }).click();
    await expect(dialogo).toBeHidden();
    await expect(
      mayra.getByText("Estás en Caja 1", { exact: true }),
    ).toBeAttached();
  });
});
