import { describe, expect, it } from "vitest";
import { autorizarEnDatafono } from "./pago-simulado";

describe("datáfono simulado", () => {
  it("aprobada: devuelve un código de autorización de 6 dígitos", () => {
    expect(autorizarEnDatafono("aprobada", () => 0.0421)).toEqual({
      aprobada: true,
      codigo: "042100",
    });
  });

  it("rechazos con su motivo", () => {
    expect(autorizarEnDatafono("fondos")).toEqual({
      aprobada: false,
      motivo: "Fondos insuficientes.",
    });
    expect(autorizarEnDatafono("banco").aprobada).toBe(false);
  });
});
