/**
 * Reglas de las promociones, sin base de datos: qué promoción vale hoy
 * y qué precio deja. Las usan la caja (para mostrar) y el cobro (que
 * vuelve a calcular en el servidor).
 */
import { porcentajeDe } from "./dinero";

export type ReglaPromocion = {
  id: number;
  titulo: string;
  etiqueta: string | null;
  tipo: "precio" | "porcentaje";
  productoId: number | null;
  categoriaId: number | null;
  precioPromoCentavos: number | null;
  descuentoBp: number | null;
  /** «0,6»; null o vacío = todos los días. */
  dias: string | null;
  iniciaEn: Date;
  terminaEn: Date | null;
  activa: boolean;
};

export const NOMBRE_DIA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const NOMBRE_DIA_LARGO = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];

/** Ecuador continental: UTC−5 todo el año. */
const DESFASE_ECUADOR = 5 * 3_600_000;

/** Día de la semana en Ecuador (0 = domingo). */
export function diaEnEcuador(ahora: Date) {
  return new Date(ahora.getTime() - DESFASE_ECUADOR).getUTCDay();
}

export function diasDe(texto: string | null): number[] | null {
  if (!texto?.trim()) return null;
  const dias = texto
    .split(",")
    .map(Number)
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  return dias.length ? [...new Set(dias)].sort() : null;
}

/** «Todos los días», «Martes», «Sáb y Dom», «Lun a Vie»… */
export function describirDias(texto: string | null) {
  const dias = diasDe(texto);
  if (!dias || dias.length === 7) return "Todos los días";
  if (dias.join() === "1,2,3,4,5") return "Lunes a viernes";
  if (dias.join() === "0,6") return "Fines de semana";
  if (dias.length === 1) {
    const d = NOMBRE_DIA_LARGO[dias[0]];
    return d[0].toUpperCase() + d.slice(1);
  }
  // Semana empezando en lunes.
  const orden = [...dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const nombres = orden.map((d) => NOMBRE_DIA[d]);
  return `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`;
}

export type EstadoPromocion =
  | "vigente"
  | "otro-dia"
  | "programada"
  | "terminada"
  | "pausada";

export function estadoDePromocion(
  p: Pick<ReglaPromocion, "activa" | "iniciaEn" | "terminaEn" | "dias">,
  ahora = new Date(),
): EstadoPromocion {
  if (!p.activa) return "pausada";
  if (p.iniciaEn > ahora) return "programada";
  if (p.terminaEn && p.terminaEn <= ahora) return "terminada";
  const dias = diasDe(p.dias);
  if (dias && !dias.includes(diaEnEcuador(ahora))) return "otro-dia";
  return "vigente";
}

/** Precio que deja una promoción, o null si no aplica a ese producto. */
export function precioSegun(
  p: ReglaPromocion,
  producto: { id: number; categoriaId: number; precioCentavos: number },
): number | null {
  const aplica =
    p.productoId === producto.id ||
    (p.productoId === null && p.categoriaId === producto.categoriaId);
  if (!aplica) return null;
  const precio =
    p.tipo === "precio"
      ? p.precioPromoCentavos
      : p.descuentoBp
        ? producto.precioCentavos -
          porcentajeDe(producto.precioCentavos, p.descuentoBp)
        : null;
  // Solo cuenta si de verdad baja el precio.
  if (precio === null || precio <= 0 || precio >= producto.precioCentavos)
    return null;
  return precio;
}

export type PrecioConPromocion = {
  precioCentavos: number;
  precioNormalCentavos: number;
  promocion: { id: number; titulo: string; etiqueta: string | null } | null;
};

/** Entre las promociones vigentes ahora, la que deja el precio más bajo. */
export function aplicarPromociones(
  producto: { id: number; categoriaId: number; precioCentavos: number },
  promociones: readonly ReglaPromocion[],
  ahora = new Date(),
): PrecioConPromocion {
  let mejor: PrecioConPromocion = {
    precioCentavos: producto.precioCentavos,
    precioNormalCentavos: producto.precioCentavos,
    promocion: null,
  };
  for (const p of promociones) {
    if (estadoDePromocion(p, ahora) !== "vigente") continue;
    const precio = precioSegun(p, producto);
    if (precio !== null && precio < mejor.precioCentavos) {
      mejor = {
        precioCentavos: precio,
        precioNormalCentavos: producto.precioCentavos,
        promocion: { id: p.id, titulo: p.titulo, etiqueta: p.etiqueta },
      };
    }
  }
  return mejor;
}
