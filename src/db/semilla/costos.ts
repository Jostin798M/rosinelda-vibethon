import type { TipoInsumo, Unidad } from "@/db/esquema";

/**
 * Precios de compra de referencia en Ibarra (diciembre de 2026), en
 * dólares por kilo, litro o unidad. Son aproximados: sirven para que el
 * análisis de la demostración tenga cifras creíbles.
 */
const PRECIO: Record<string, number> = {
  Fresa: 3.2,
  "Durazno en almíbar": 4.5,
  Banano: 0.9,
  Piña: 1.2,
  Papaya: 1.1,
  Mango: 2,
  Mora: 3,
  "Crema chantilly": 6.5,
  Leche: 1.1,
  "Queso rallado": 9,
  "Queso en lonchas": 8,
  "Salsa de mora": 5,
  "Salsa de chocolate": 6,
  Nutella: 14,
  Grageas: 8,
  "Jarabe para granizado": 4,
  Hielo: 0.25,
  "Café en grano": 16,
  "Chocolate en polvo": 10,
  Barquillos: 0.05,
  Conos: 0.08,
  "Canastas de galleta": 0.15,
  Vasos: 0.06,
  "Paletas de fruta": 0.45,
  "Mezcla para crepes": 2.5,
  "Mezcla para waffles": 2.8,
  "Pan de molde": 0.12,
  Jamón: 9,
  Huevos: 0.15,
  Nachos: 7,
  Aceitunas: 0.04,
  Humitas: 0.6,
  Quimbolitos: 0.55,
  "Tamales lojanos": 0.9,
  Arepas: 0.7,
  Quesadillas: 0.65,
};

/** Helado de la casa: insumos y mano de obra, por kilo. */
const PRECIO_HELADO = 4.2;

/** Cuánto dura desde que llega, por tipo (null = no vence). */
const VIDA_UTIL: Record<TipoInsumo, number | null> = {
  helado: 30,
  fruta: 5,
  lacteo: 8,
  topping: 90,
  cafeteria: 180,
  cocina: 10,
  preparado: 5,
  empaque: null,
  otro: null,
};

const VIDA_UTIL_NOMBRE: Record<string, number | null> = {
  "Durazno en almíbar": 30,
  Banano: 4,
  "Crema chantilly": 5,
  Leche: 7,
  "Queso rallado": 15,
  Nachos: 60,
  Aceitunas: 45,
  Huevos: 21,
  "Pan de molde": 7,
  "Queso en lonchas": 15,
  "Paletas de fruta": 60,
  "Mezcla para crepes": 6,
  "Mezcla para waffles": 6,
};

/** Días que tarda el proveedor, por tipo. */
const DIAS_ENTREGA: Record<TipoInsumo, number> = {
  helado: 1,
  fruta: 1,
  lacteo: 2,
  topping: 3,
  cafeteria: 4,
  cocina: 2,
  preparado: 1,
  empaque: 5,
  otro: 1,
};

export function vidaUtil(nombre: string, tipo: TipoInsumo) {
  return nombre in VIDA_UTIL_NOMBRE
    ? (VIDA_UTIL_NOMBRE[nombre] ?? null)
    : VIDA_UTIL[tipo];
}

export function diasEntrega(tipo: TipoInsumo) {
  return DIAS_ENTREGA[tipo];
}

/**
 * Lo que costó comprar `cantidad` (en la unidad del insumo). `variacion`
 * mueve el precio (1 = de referencia), como pasa de una compra a otra.
 */
export function costoDeCompra(
  insumo: { nombre: string; tipo: TipoInsumo; unidad: Unidad },
  cantidad: number,
  variacion = 1,
) {
  const precio =
    insumo.tipo === "helado" ? PRECIO_HELADO : (PRECIO[insumo.nombre] ?? 2);
  const unidades = insumo.unidad === "unidad" ? cantidad : cantidad / 1000;
  return Math.max(1, Math.round(unidades * precio * variacion * 100));
}
