import { describe, expect, it } from "vitest";
import {
  aplicarPromociones,
  describirDias,
  diaEnEcuador,
  estadoDePromocion,
  type ReglaPromocion,
} from "./promociones";

// Martes 15 dic 2026, 10:00 en Ecuador (15:00 UTC).
const martes = new Date(Date.UTC(2026, 11, 15, 15));
// Martes 23:30 en Ecuador = miércoles 04:30 UTC: sigue siendo martes aquí.
const martesNoche = new Date(Date.UTC(2026, 11, 16, 4, 30));

const regla = (cambios: Partial<ReglaPromocion> = {}): ReglaPromocion => ({
  id: 1,
  titulo: "Martes de Copa Amor",
  etiqueta: "Martes",
  tipo: "precio",
  productoId: 10,
  categoriaId: null,
  precioPromoCentavos: 375,
  descuentoBp: null,
  dias: "2",
  iniciaEn: new Date(Date.UTC(2026, 0, 1)),
  terminaEn: null,
  activa: true,
  ...cambios,
});
const copaAmor = { id: 10, categoriaId: 1, precioCentavos: 450 };

describe("promociones", () => {
  it("el día se cuenta en hora de Ecuador", () => {
    expect(diaEnEcuador(martes)).toBe(2);
    expect(diaEnEcuador(martesNoche)).toBe(2);
  });

  it("estado según activa, fechas y días", () => {
    expect(estadoDePromocion(regla(), martes)).toBe("vigente");
    expect(estadoDePromocion(regla({ dias: "0,6" }), martes)).toBe("otro-dia");
    expect(estadoDePromocion(regla({ activa: false }), martes)).toBe("pausada");
    expect(
      estadoDePromocion(
        regla({ iniciaEn: new Date(Date.UTC(2027, 0, 1)) }),
        martes,
      ),
    ).toBe("programada");
    expect(
      estadoDePromocion(
        regla({ terminaEn: new Date(Date.UTC(2026, 11, 1)) }),
        martes,
      ),
    ).toBe("terminada");
  });

  it("precio especial solo el día que toca", () => {
    expect(aplicarPromociones(copaAmor, [regla()], martes)).toEqual({
      precioCentavos: 375,
      precioNormalCentavos: 450,
      promocion: { id: 1, titulo: "Martes de Copa Amor", etiqueta: "Martes" },
    });
    expect(
      aplicarPromociones(copaAmor, [regla({ dias: "3" })], martes).promocion,
    ).toBeNull();
  });

  it("porcentaje a una categoría; gana el precio más bajo", () => {
    const categoria = regla({
      id: 2,
      titulo: "Copas −20 %",
      tipo: "porcentaje",
      productoId: null,
      categoriaId: 1,
      precioPromoCentavos: null,
      descuentoBp: 2000,
      dias: null,
    });
    // 450 − 20 % = 360 < 375
    expect(
      aplicarPromociones(copaAmor, [regla(), categoria], martes).precioCentavos,
    ).toBe(360);
    // No aplica a otra categoría.
    expect(
      aplicarPromociones(
        { id: 11, categoriaId: 2, precioCentavos: 300 },
        [categoria],
        martes,
      ).promocion,
    ).toBeNull();
  });

  it("una «promoción» que no baja el precio se ignora", () => {
    expect(
      aplicarPromociones(
        copaAmor,
        [regla({ precioPromoCentavos: 500 })],
        martes,
      ).precioCentavos,
    ).toBe(450);
  });

  it("describe los días", () => {
    expect(describirDias(null)).toBe("Todos los días");
    expect(describirDias("2")).toBe("Martes");
    expect(describirDias("1,2,3,4,5")).toBe("Lunes a viernes");
    expect(describirDias("0,6")).toBe("Fines de semana");
    expect(describirDias("0,5,1")).toBe("Lun, Vie y Dom");
  });
});
