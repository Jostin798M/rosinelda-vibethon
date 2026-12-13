import { describe, expect, it } from "vitest";
import { leerPara, rutaDePedido, textoDePara } from "./pedido-web";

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
