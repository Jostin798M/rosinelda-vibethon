/**
 * Qué ingredientes son básicos al crear una receta (se puede cambiar en
 * cada producto): sin ellos el producto no se vende. Las bolas de helado,
 * lo que se vende preparado, el café o el chocolate de una bebida y las
 * masas. Lo demás (conos, toppings, frutas de adorno) puede faltar: se
 * vende con aviso.
 *
 * La migración 0015 aplica la misma regla a las recetas que ya existían.
 */
const TIPOS_BASICOS = new Set(["helado", "preparado", "cafeteria"]);
const NOMBRES_BASICOS = /^(mezcla para|pan de molde)/i;

export function esBasicoPorDefecto(insumo: { tipo: string; nombre: string }) {
  return TIPOS_BASICOS.has(insumo.tipo) || NOMBRES_BASICOS.test(insumo.nombre);
}
