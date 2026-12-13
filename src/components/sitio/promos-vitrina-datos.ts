import type { DatosDelSitio, ProductoDelSitio } from "@/datos/sitio";
import { formatearDolares } from "@/lib/dinero";
import { coloresDe } from "./colores";
import type { PromoVitrina } from "./vitrina-promos";

/** Frutas recortadas que acompañan a cada lámina, según su color. */
const FRUTAS: [RegExp, [string, string]][] = [
  [/fresa|frutilla|rosinelda|cereza|sand[ií]a/i, ["fresa", "cereza"]],
  [/mora|uva|frambuesa|amor/i, ["frambuesa", "cereza"]],
  [/kiwi|lim[oó]n|guan[aá]bana|menta/i, ["kiwi", "fresa"]],
  [
    /maracuy|mango|pi[ñn]a|tropical|durazno|naranj|banan|papaya|waffle|crepe/i,
    ["naranja-desenfocada", "fresa"],
  ],
];
const PARES: [string, string][] = [
  ["fresa", "kiwi"],
  ["cereza", "naranja-desenfocada"],
  ["frambuesa", "fresa"],
];

/**
 * Prepara las promociones vigentes para la vitrina del sitio: precio de
 * antes y de ahora, el sello, la foto (la del producto o, si es de una
 * categoría, la del primer producto con foto) y los colores de su fruta.
 */
export function promocionesEnVitrina(
  promociones: DatosDelSitio["promociones"],
  productos: ProductoDelSitio[],
): PromoVitrina[] {
  return promociones.map((p, i) => {
    const producto = productos.find((x) => x.id === p.productoId) ?? null;
    const deCategoria =
      producto ??
      productos.find((x) => x.categoriaId === p.categoriaId && x.imagenUrl) ??
      null;
    // El producto ya llega con el precio rebajado; el normal va aparte.
    const antes = producto
      ? (producto.precioNormalCentavos ?? producto.precioCentavos)
      : null;

    let ahora: number | null = null;
    let sello: PromoVitrina["sello"];
    if (p.tipo === "precio" && p.precioPromoCentavos != null) {
      ahora = p.precioPromoCentavos;
      sello =
        antes && antes > ahora
          ? {
              arriba: `−${Math.round(((antes - ahora) / antes) * 100)} %`,
              abajo: "descuento",
            }
          : { arriba: formatearDolares(ahora), abajo: "precio promo" };
    } else {
      const bp = p.descuentoBp ?? 0;
      if (producto) ahora = producto.precioCentavos;
      sello = {
        arriba: `−${Number((bp / 100).toFixed(1))} %`,
        abajo: producto ? "descuento" : `en ${p.categoria ?? "la categoría"}`,
      };
    }

    const texto = `${p.titulo} ${p.descripcion ?? ""} ${deCategoria?.nombre ?? ""}`;
    return {
      id: p.id,
      titulo: p.titulo,
      etiqueta: p.etiqueta,
      descripcion: p.descripcion,
      sello,
      antesCentavos: antes,
      ahoraCentavos: ahora,
      imagen: deCategoria?.imagenUrl ?? null,
      colores: coloresDe({
        nombre: deCategoria?.nombre ?? p.titulo,
        descripcion: texto,
      }),
      frutas:
        FRUTAS.find(([re]) => re.test(texto))?.[1] ?? PARES[i % PARES.length],
      producto,
    };
  });
}
