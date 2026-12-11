/**
 * Conteo del efectivo al cerrar la caja. En Ecuador circula el dólar:
 * billetes de $1 a $50 y monedas de 1¢ a $1 (la de $1 también es común).
 */

export type Denominacion = {
  clave: string;
  valorCentavos: number;
  nombre: string;
  forma: "billete" | "moneda";
};

export const DENOMINACIONES: readonly Denominacion[] = [
  { clave: "b50", valorCentavos: 5000, nombre: "$50", forma: "billete" },
  { clave: "b20", valorCentavos: 2000, nombre: "$20", forma: "billete" },
  { clave: "b10", valorCentavos: 1000, nombre: "$10", forma: "billete" },
  { clave: "b5", valorCentavos: 500, nombre: "$5", forma: "billete" },
  { clave: "b1", valorCentavos: 100, nombre: "$1", forma: "billete" },
  { clave: "m100", valorCentavos: 100, nombre: "$1", forma: "moneda" },
  { clave: "m50", valorCentavos: 50, nombre: "50¢", forma: "moneda" },
  { clave: "m25", valorCentavos: 25, nombre: "25¢", forma: "moneda" },
  { clave: "m10", valorCentavos: 10, nombre: "10¢", forma: "moneda" },
  { clave: "m5", valorCentavos: 5, nombre: "5¢", forma: "moneda" },
  { clave: "m1", valorCentavos: 1, nombre: "1¢", forma: "moneda" },
];

/** Cantidad de cada denominación, por clave. */
export type Conteo = Record<string, number>;

/** Deja solo claves conocidas y cantidades enteras de 0 a 9999. */
export function limpiarConteo(conteo: Record<string, unknown>): Conteo {
  const limpio: Conteo = {};
  for (const d of DENOMINACIONES) {
    const n = Number(conteo[d.clave] ?? 0);
    if (!Number.isInteger(n) || n < 0 || n > 9999) {
      throw new RangeError(`Cantidad inválida de ${d.forma}s de ${d.nombre}.`);
    }
    if (n > 0) limpio[d.clave] = n;
  }
  return limpio;
}

/** Total en centavos de un conteo. */
export function totalDelConteo(conteo: Conteo): number {
  return DENOMINACIONES.reduce(
    (s, d) => s + (conteo[d.clave] ?? 0) * d.valorCentavos,
    0,
  );
}

export type Cuadre = "cuadra" | "sobra" | "falta";

export function cuadreDe(diferenciaCentavos: number): Cuadre {
  if (diferenciaCentavos === 0) return "cuadra";
  return diferenciaCentavos > 0 ? "sobra" : "falta";
}
