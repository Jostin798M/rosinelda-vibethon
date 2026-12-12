import { expect, test } from "@playwright/test";
import { entrarACaja, ingresar } from "./ayudas";

test.describe("intercambio de caja", () => {
  test("dos cajeros se cambian solo de puesto, luego con todo el cajón @al-final", async ({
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
    await mayra.getByRole("button", { name: "Cambiarme de caja" }).click();
    const dialogo = mayra.getByRole("dialog", { name: "Cambiarme de caja" });
    await dialogo
      .getByRole("radio", { name: /^Caja 2 / })
      .check({ force: true });
    await expect(dialogo.getByText("Atiende Luis")).toBeVisible();
    // Solo de puesto: el dinero se queda, salvo lo que se lleva.
    const aLuis = dialogo.getByRole("radio", { name: /^Luis Cevallos/ });
    if (await aLuis.count()) await aLuis.check({ force: true });
    await dialogo.getByText("Me cambio con Luis, el dinero se queda").click();
    await dialogo.getByLabel("Tú llevas a Caja 2").fill("1");
    await dialogo.getByRole("button", { name: "Cambiarme con Luis" }).click();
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

    // Con todo: el cajón de cada uno viaja con su dueño de turno.
    await mayra.reload();
    await mayra.getByRole("button", { name: "Cambiarme de caja" }).click();
    await dialogo
      .getByRole("radio", { name: /^Caja 1 / })
      .check({ force: true });
    // Si hay más gente en esa caja, se elige a Luis.
    const conLuis = dialogo.getByRole("radio", { name: /^Luis Cevallos/ });
    if (await conLuis.count()) await conLuis.check({ force: true });
    // Lo normal (ya elegido): cada quien con su dinero.
    await expect(
      dialogo.getByRole("radio", {
        name: /^Me cambio con Luis, cada quien con su dinero/,
      }),
    ).toBeChecked();
    await expect(dialogo.getByLabel("Tú llevas a Caja 1")).toHaveCount(0);
    await dialogo.getByRole("button", { name: "Cambiarme con Luis" }).click();
    await expect(dialogo).toBeHidden();
    await expect(
      mayra.getByText("Estás en Caja 1", { exact: true }),
    ).toBeAttached();
    await luis.goto("/panel/caja");
    await expect(
      luis.getByText("Estás en Caja 2", { exact: true }),
    ).toBeAttached();
    await luis.goto("/panel/cierres");
    await luis
      .getByRole("link", { name: /^Caja 2, .*Abierta$/ })
      .first()
      .click();
    await expect(
      luis.getByRole("heading", { name: "El cajón cambió de caja" }),
    ).toBeVisible();
  });
});
