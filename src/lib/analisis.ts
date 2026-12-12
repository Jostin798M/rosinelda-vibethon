/**
 * Cálculos del análisis del negocio, sin base de datos (para probarlos
 * con números a mano). Las fuentes de cada método:
 * - Punto de reorden con stock de seguridad: ROP = consumo diario × días
 *   de entrega + z·σ·√días, con z = 1,65 (95 % de los días sin quiebre).
 * - Pronóstico: promedio del mismo día de la semana; la banda sale de
 *   los errores de ese método en los días pasados (dejando uno fuera).
 * - Matriz de menú (Kasavana y Smith, 1982): popular si vende al menos
 *   el 70 % de lo que le tocaría en partes iguales; rentable si su margen
 *   supera el margen promedio ponderado por lo vendido.
 */

export const Z_95 = 1.65;
/** Días entre un pedido y el siguiente, si no se dice otra cosa. */
export const CICLO_DIAS = 7;
/** Días de entrega cuando el insumo no los tiene. */
export const ENTREGA_POR_DEFECTO = 2;

export function media(valores: number[]) {
  return valores.length
    ? valores.reduce((s, v) => s + v, 0) / valores.length
    : 0;
}

/** Desviación estándar muestral (0 con menos de dos valores). */
export function desviacion(valores: number[]) {
  if (valores.length < 2) return 0;
  const m = media(valores);
  return Math.sqrt(
    valores.reduce((s, v) => s + (v - m) ** 2, 0) / (valores.length - 1),
  );
}

/** Cuantil con interpolación lineal (q entre 0 y 1). */
export function cuantil(valores: number[], q: number) {
  if (valores.length === 0) return 0;
  const o = [...valores].sort((a, b) => a - b);
  const pos = (o.length - 1) * q;
  const i = Math.floor(pos);
  const resto = pos - i;
  return o[i] + (o[Math.min(i + 1, o.length - 1)] - o[i]) * resto;
}

export type Urgencia = "ya" | "pronto" | null;

/**
 * Cuándo y cuánto comprar de un insumo. El pedido llena hasta cubrir la
 * entrega más un ciclo, sin pasar de lo que cabe en bodega ni de lo que
 * se alcanza a usar antes de que venza.
 */
export function sugerirCompra(d: {
  stock: number;
  consumoDiario: number;
  desviacionDiaria: number;
  diasEntrega: number | null;
  capacidad: number | null;
  vidaUtilDias: number | null;
  ciclo?: number;
}) {
  const entrega = d.diasEntrega ?? ENTREGA_POR_DEFECTO;
  const ciclo = d.ciclo ?? CICLO_DIAS;
  const seguridad = Z_95 * d.desviacionDiaria * Math.sqrt(entrega);
  const reorden = d.consumoDiario * entrega + seguridad;
  const cobertura =
    d.consumoDiario > 0 ? d.stock / d.consumoDiario : Number.POSITIVE_INFINITY;
  let objetivo = d.consumoDiario * (entrega + ciclo) + seguridad;
  if (d.capacidad) objetivo = Math.min(objetivo, d.capacidad);
  if (d.vidaUtilDias)
    objetivo = Math.min(objetivo, d.consumoDiario * d.vidaUtilDias + seguridad);
  const cantidad =
    d.consumoDiario > 0 ? Math.max(0, Math.ceil(objetivo - d.stock)) : 0;
  const urgencia: Urgencia =
    d.consumoDiario <= 0 || cantidad === 0
      ? null
      : d.stock <= reorden
        ? "ya"
        : d.stock <= reorden + d.consumoDiario * 2
          ? "pronto"
          : null;
  return {
    entrega,
    seguridad: Math.ceil(seguridad),
    reorden: Math.ceil(reorden),
    cobertura,
    cantidad,
    urgencia,
  };
}

/**
 * Cuánto de cada lote se alcanza a usar antes de que venza, si se sigue
 * consumiendo al ritmo de siempre y se usa primero lo que vence antes.
 * Los lotes deben venir en ese orden.
 */
export function riesgoDeVencimiento<
  L extends { cantidadRestante: number; expiraEn: Date | null },
>(lotes: L[], consumoDiario: number, ahora: number) {
  let antes = 0;
  return lotes.map((l) => {
    const dias = l.expiraEn
      ? (l.expiraEn.getTime() - ahora) / 86_400_000
      : Number.POSITIVE_INFINITY;
    // Lo vencido se bota: no se usa ni hace esperar a los demás.
    if (dias <= 0) return { ...l, seBota: l.cantidadRestante, vencido: true };
    const desde = antes;
    antes += l.cantidadRestante;
    if (!l.expiraEn) return { ...l, seBota: 0, vencido: false };
    const usado = Math.min(
      l.cantidadRestante,
      Math.max(0, consumoDiario * dias - desde),
    );
    return {
      ...l,
      seBota: Math.round(l.cantidadRestante - usado),
      vencido: false,
    };
  });
}

/** Día de la semana (0 = domingo) de «2026-12-12». */
export function diaDeSemana(dia: string) {
  return new Date(`${dia}T12:00:00Z`).getUTCDay();
}

export function sumarDias(dia: string, n: number) {
  return new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** Lo esperado para `dia` con los otros días: el mismo día de la semana. */
function esperado(otros: { dia: string; valor: number }[], dia: string) {
  const ds = diaDeSemana(dia);
  const mismos = otros
    .filter((h) => diaDeSemana(h.dia) === ds)
    .slice(-4)
    .map((h) => h.valor);
  if (mismos.length) return media(mismos);
  return media(otros.slice(-7).map((h) => h.valor));
}

/**
 * Pronóstico de los próximos días con su banda. p50 es el promedio del
 * mismo día de la semana. La banda sale de cuánto se equivocó ese mismo
 * método con cada día pasado, calculado sin ese día (dejando uno fuera):
 * p10 y p90 son esos errores, centrados en su mediana. Con menos de 5
 * días para comparar, una banda de ±25 %.
 */
export function pronosticar(
  serie: { dia: string; valor: number }[],
  horizonte: number,
) {
  const errores: number[] = [];
  let absoluto = 0;
  let real = 0;
  if (serie.length >= 7)
    for (const [i, d] of serie.entries()) {
      const f = esperado(
        serie.filter((_, j) => j !== i),
        d.dia,
      );
      if (f <= 0) continue;
      errores.push(d.valor / f);
      absoluto += Math.abs(d.valor - f);
      real += d.valor;
    }
  const pocos = errores.length < 5;
  const centro = pocos ? 1 : cuantil(errores, 0.5);
  const bajo = pocos ? 0.75 : cuantil(errores, 0.1) / centro;
  const alto = pocos ? 1.25 : cuantil(errores, 0.9) / centro;
  const ultimo = serie.at(-1)?.dia;
  const dias = [];
  if (ultimo)
    for (let n = 1; n <= horizonte; n++) {
      const dia = sumarDias(ultimo, n);
      const p50 = esperado(serie, dia);
      dias.push({
        dia,
        p10: Math.round(p50 * bajo),
        p50: Math.round(p50),
        p90: Math.round(p50 * alto),
      });
    }
  return {
    dias,
    /** Error porcentual ponderado del método en el pasado (null = sin datos). */
    wape: real > 0 ? absoluto / real : null,
    pruebas: errores.length,
  };
}

export type ClaseMenu = "estrella" | "popular" | "rentable" | "revisar";

/**
 * Matriz de ingeniería de menú. `margen` es por unidad (precio sin IVA
 * menos costo de la receta).
 */
export function matrizDeMenu<T extends { vendidos: number; margen: number }>(
  items: T[],
) {
  const total = items.reduce((s, i) => s + i.vendidos, 0);
  const umbral = items.length ? 0.7 / items.length : 0;
  const margenPromedio =
    total > 0
      ? items.reduce((s, i) => s + i.margen * i.vendidos, 0) / total
      : 0;
  return {
    margenPromedio,
    umbralPopularidad: umbral,
    items: items.map((i) => {
      const popular = total > 0 && i.vendidos / total >= umbral;
      const rentable = i.margen >= margenPromedio;
      const clase: ClaseMenu = popular
        ? rentable
          ? "estrella"
          : "popular"
        : rentable
          ? "rentable"
          : "revisar";
      return { ...i, participacion: total ? i.vendidos / total : 0, clase };
    }),
  };
}
