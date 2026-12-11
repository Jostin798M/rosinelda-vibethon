import { describe, expect, it } from "vitest";
import {
  autorizarTarjeta,
  erroresDeTarjeta,
  marcaDe,
  pasaLuhn,
  TARJETAS_DE_PRUEBA,
} from "./pago-simulado";

const hoy = new Date(2026, 11, 11);

describe("pago simulado", () => {
  it("Luhn y marca", () => {
    expect(pasaLuhn("4111111111111111")).toBe(true);
    expect(pasaLuhn("4111111111111112")).toBe(false);
    expect(marcaDe("5555555555554444")).toBe("Mastercard");
    expect(marcaDe("378282246310005")).toBe("American Express");
  });

  it("detecta lo mal escrito antes de cobrar", () => {
    expect(
      erroresDeTarjeta(
        { numero: "4111 1111 1111 1112", vencimiento: "13/30", cvv: "12" },
        hoy,
      ),
    ).toEqual({
      numero: "Revisa el número de la tarjeta.",
      vencimiento: "Escribe el vencimiento como MM/AA.",
      cvv: "El código de seguridad tiene 3 dígitos.",
    });
    expect(
      erroresDeTarjeta(
        {
          numero: TARJETAS_DE_PRUEBA.aprobada,
          vencimiento: "11/26",
          cvv: "123",
        },
        hoy,
      ),
    ).toEqual({ vencimiento: "La tarjeta está vencida." });
    expect(
      erroresDeTarjeta(
        {
          numero: TARJETAS_DE_PRUEBA.aprobada,
          vencimiento: "12/26",
          cvv: "123",
        },
        hoy,
      ),
    ).toEqual({});
  });

  it("aprueba o rechaza según el número de prueba", () => {
    expect(autorizarTarjeta(TARJETAS_DE_PRUEBA.aprobada)).toEqual({
      aprobada: true,
      marca: "Visa",
      ultimos4: "1111",
    });
    expect(autorizarTarjeta(TARJETAS_DE_PRUEBA.fondos)).toMatchObject({
      aprobada: false,
      motivo: "Fondos insuficientes.",
    });
    expect(autorizarTarjeta(TARJETAS_DE_PRUEBA.banco).aprobada).toBe(false);
    for (const t of Object.values(TARJETAS_DE_PRUEBA)) {
      expect(pasaLuhn(t.replaceAll(" ", "")), t).toBe(true);
    }
  });
});
