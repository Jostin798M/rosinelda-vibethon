/**
 * Convierte un nombre en un fragmento de URL legible:
 * «Copa Rosinelda» → «copa-rosinelda», «Café con leche (grande)» →
 * «cafe-con-leche-grande». Sin tildes, ñ → n, solo letras, números y
 * guiones.
 */
export function aSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Primer slug libre: «copa», «copa-2», «copa-3»… */
export function slugLibre(base: string, ocupados: ReadonlySet<string>): string {
  const limpio = aSlug(base) || "item";
  if (!ocupados.has(limpio)) return limpio;
  for (let n = 2; ; n++) {
    const candidato = `${limpio}-${n}`;
    if (!ocupados.has(candidato)) return candidato;
  }
}

/**
 * Texto listo para comparar en una búsqueda: sin tildes, sin mayúsculas
 * y con los espacios repetidos juntados. «Guanábana», «GUANABANA» y
 * «guanabana» quedan iguales; la ñ se trata como n.
 */
export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * ¿El texto coincide con la búsqueda? Todas las palabras buscadas deben
 * aparecer, en cualquier orden: «copa fresa» encuentra «Copa de fresa
 * con crema».
 */
export function coincideBusqueda(texto: string, busqueda: string): boolean {
  const palabras = normalizarBusqueda(busqueda).split(" ").filter(Boolean);
  if (palabras.length === 0) return true;
  const en = normalizarBusqueda(texto);
  return palabras.every((p) => en.includes(p));
}
