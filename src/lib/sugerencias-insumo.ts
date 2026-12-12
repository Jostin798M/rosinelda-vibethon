import type { TipoInsumo } from "@/db/esquema";

/** Cuánto suele durar desde que llega, por tipo (null = no vence). */
export const VIDA_UTIL_POR_TIPO: Record<TipoInsumo, number | null> = {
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

/** Cuánto suele tardar el proveedor, por tipo. */
export const DIAS_ENTREGA_POR_TIPO: Record<TipoInsumo, number> = {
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
