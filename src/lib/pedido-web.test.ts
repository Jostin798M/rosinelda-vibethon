import { describe, expect, it } from "vitest";
import {
  decodificarPedido,
  enlaceWhatsApp,
  leerPara,
  numeroWhatsApp,
  rutaDePedido,
  textoDePara,
} from "./pedido-web";

// 13 dic 2026, 10:00 en Ecuador (UTC−5).
const ahora = Date.UTC(2026, 11, 13, 15, 0);

describe("para cuándo es el pedido", () => {
  it("lee la hora de Ecuador y la vuelve a mostrar", () => {
    const ms = leerPara("2026-12-13T15:30", ahora);
    expect(ms).toBe(Date.UTC(2026, 11, 13, 20, 30));
    expect(textoDePara(ms as number, ahora)).toBe("hoy 15:30");
    expect(
      textoDePara(leerPara("2026-12-14T10:00", ahora) as number, ahora),
    ).toBe("mañana 10:00");
  });

  it("no acepta horas pasadas, muy lejanas ni texto raro", () => {
    expect(leerPara("2026-12-13T08:00", ahora)).toBeNull();
    expect(leerPara("2027-01-30T10:00", ahora)).toBeNull();
    expect(leerPara("hoy", ahora)).toBeNull();
    expect(leerPara(["2026-12-13T15:30"], ahora)).toBeNull();
  });

  it("va en el enlace solo si se eligió", () => {
    const l = [{ productoId: 3, cantidad: 2 }];
    expect(rutaDePedido(l, "retiro")).toBe(
      "/panel/caja?pedido=3x2&entrega=retiro",
    );
    expect(rutaDePedido(l, "domicilio", "2026-12-13T15:30")).toBe(
      "/panel/caja?pedido=3x2&entrega=domicilio&para=2026-12-13T15%3A30",
    );
  });
});

describe("WhatsApp del cliente", () => {
  it("lleva el número con código de país", () => {
    expect(numeroWhatsApp("0991234567")).toBe("593991234567");
    expect(numeroWhatsApp("+593 99 123 4567")).toBe("593991234567");
    expect(numeroWhatsApp("+57 300 123 4567")).toBe("573001234567");
  });
  it("el texto va codificado en el enlace", () => {
    expect(enlaceWhatsApp("0991234567", "Hola, Ana & co")).toBe(
      "https://wa.me/593991234567?text=Hola%2C%20Ana%20%26%20co",
    );
  });
});

describe("ingredientes quitados en el enlace", () => {
  it("van y vuelven sin perderse; lo mal escrito no entra", () => {
    const lineas = [
      { productoId: 12, cantidad: 2, sin: [7, 9] },
      { productoId: 15, cantidad: 1 },
    ];
    const ruta = rutaDePedido(lineas, "retiro");
    expect(ruta).toBe("/panel/caja?pedido=12x2s7-9.15x1&entrega=retiro");
    expect(decodificarPedido("12x2s7-9.15x1")).toEqual(lineas);
    expect(decodificarPedido("12x2s7-7")).toEqual([
      { productoId: 12, cantidad: 2, sin: [7] },
    ]);
    expect(decodificarPedido("12x2sx")).toEqual([]);
  });
});
