/**
 * Qué lleva cada unidad de un producto cuando en bodega no alcanza para
 * todas. Se reparte unidad por unidad: mientras haya un ingrediente para
 * la porción completa, va; cuando ya no, esa unidad (y las siguientes)
 * van sin él. Así, de 30 copas pueden salir 14 completas, 1 sin
 * barquillos y 15 sin barquillos ni banano.
 *
 * La usan la caja (para avisar antes de cobrar) y el cobro (para
 * descontar y anotarlo en la factura), así dicen lo mismo.
 */

/** Con esta cantidad o menos, el producto aparece como «quedan pocas». */
export const POCAS_PORCIONES = 5;

export type IngredienteConStock = {
  insumoId: number;
  nombre: string;
  /** Lo que lleva una porción. */
  cantidad: number;
  stock: number;
  /** Sin este no se vende (ver lib/basicos). */
  basico?: boolean;
};

export type GrupoDeUnidades = {
  cantidad: number;
  /** Nombres de lo que no lleva (vacío = completa). */
  faltan: string[];
};

/**
 * Reparte `unidades` de un producto. `restante` es el stock que queda por
 * insumo; se descuenta aquí, así varias líneas del mismo pedido se lo
 * reparten en orden. Devuelve los grupos (en orden: primero las
 * completas) y cuántas unidades no se pueden vender: les falta un
 * ingrediente básico o no tendrían ninguno.
 */
export function repartirUnidades(
  receta: readonly IngredienteConStock[],
  unidades: number,
  restante: Map<number, number>,
) {
  const grupos: GrupoDeUnidades[] = [];
  let vacias = 0;
  for (let u = 0; u < unidades; u++) {
    const hay = (r: IngredienteConStock) => restante.get(r.insumoId) ?? r.stock;
    const faltan = receta.filter((r) => hay(r) < r.cantidad);
    // Sin un básico, o sin ninguno, esa unidad no se puede vender: no
    // gasta nada y se cuenta aparte.
    if (
      receta.length > 0 &&
      (faltan.length === receta.length || faltan.some((r) => r.basico))
    ) {
      vacias++;
      continue;
    }
    for (const r of receta)
      if (hay(r) >= r.cantidad) restante.set(r.insumoId, hay(r) - r.cantidad);
    const nombres = faltan.map((r) => r.nombre);
    const clave = nombres.join("|");
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.faltan.join("|") === clave) ultimo.cantidad++;
    else grupos.push({ cantidad: 1, faltan: nombres });
  }
  return { grupos, vacias };
}

/** «barquillos», «barquillos ni banano», «a, b ni c». */
function sinLista(nombres: readonly string[]) {
  const n = nombres.map((x) => x.toLowerCase());
  if (n.length <= 1) return n[0] ?? "";
  return `${n.slice(0, -1).join(", ")} ni ${n.at(-1)}`;
}

/** «15 sin barquillos ni banano», «14 completas». */
export function textoDeGrupo(g: GrupoDeUnidades) {
  if (g.faltan.length === 0)
    return `${g.cantidad} ${g.cantidad === 1 ? "completa" : "completas"}`;
  return `${g.cantidad} sin ${sinLista(g.faltan)}`;
}

/** Los grupos que van sin algo, en una línea: «1 sin barquillos, 15 sin…». */
export function textoDeFaltantes(grupos: readonly GrupoDeUnidades[]) {
  return grupos
    .filter((g) => g.faltan.length > 0)
    .map(textoDeGrupo)
    .join(", ");
}

/** Ingredientes distintos que faltan en alguna unidad. */
export function ingredientesQueFaltan(grupos: readonly GrupoDeUnidades[]) {
  return [...new Set(grupos.flatMap((g) => g.faltan))];
}
