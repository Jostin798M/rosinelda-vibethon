/**
 * Cantidades de inventario legibles. En la base todo está en la unidad
 * mínima (gramos, mililitros, unidades); en pantalla se pasa a kilos o
 * litros desde 1000.
 */
import type { TipoInsumo, Unidad } from "@/db/esquema";

const numero = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 2 });

export const NOMBRE_UNIDAD: Record<Unidad, string> = {
  g: "gramos",
  ml: "mililitros",
  unidad: "unidades",
};

export function formatearCantidad(cantidad: number, unidad: Unidad): string {
  const signo = cantidad < 0 ? "−" : "";
  const valor = Math.abs(cantidad);
  if (unidad === "unidad")
    return `${signo}${numero.format(valor)} ${valor === 1 ? "unidad" : "unidades"}`;
  if (valor >= 1000)
    return `${signo}${numero.format(valor / 1000)} ${unidad === "g" ? "kg" : "L"}`;
  return `${signo}${numero.format(valor)} ${unidad}`;
}

/** Abreviatura para mostrar junto a un campo. */
export function sufijoUnidad(unidad: Unidad): string {
  return unidad === "unidad" ? "u." : unidad;
}

/** Tipos de materia prima, en el orden en que se muestran. */
export const NOMBRE_TIPO: Record<TipoInsumo, string> = {
  helado: "Helados",
  fruta: "Frutas",
  lacteo: "Lácteos y cremas",
  topping: "Salsas y toppings",
  cafeteria: "Cafetería",
  cocina: "Cocina",
  preparado: "Listos para vender",
  empaque: "Conos y empaques",
  otro: "Otros",
};

/** «600 g de 3,5 kg», o solo el stock si no hay capacidad definida. */
export function formatearContraCapacidad(
  stock: number,
  capacidad: number | null,
  unidad: Unidad,
): string {
  const actual = formatearCantidad(stock, unidad);
  return capacidad
    ? `${actual} de ${formatearCantidad(capacidad, unidad)}`
    : actual;
}
