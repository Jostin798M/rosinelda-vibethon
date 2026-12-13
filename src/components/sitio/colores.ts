const COLORES: [RegExp, string, string][] = [
  [/chocolate|brownie|caf[eé]|capuch|moka|cacao|oreo/i, "#e9cdb8", "#d4a888"],
  [/mora|uva|frambuesa|amor/i, "#e5d0f0", "#cca6e3"],
  [/fresa|frutilla|rosinelda|cereza|sand[ií]a/i, "#fbd0dc", "#f3a2ba"],
  [
    /maracuy|mango|pi[ñn]a|tropical|durazno|naranj|banan|papaya/i,
    "#fbe6a6",
    "#f4cf62",
  ],
  [/kiwi|lim[oó]n|guan[aá]bana|menta|aguacate/i, "#d4ecc4", "#b0d895"],
  [/coco|vainilla|leche|crema|queso|waffle|crepe/i, "#f6e3c4", "#e8cb95"],
];
const CELESTE: [string, string] = ["#cfe9f5", "#a3d3ec"];

/**
 * El color de la tarjeta sale de la fruta que protagoniza el producto,
 * leída de su nombre y su descripción (así un producto nuevo toma color
 * solo): [fondo, tono más intenso para el derretido de arriba].
 */
export function coloresDe(p: { nombre: string; descripcion: string | null }) {
  const texto = `${p.nombre} ${p.descripcion ?? ""}`;
  const c = COLORES.find(([re]) => re.test(texto));
  return c ? ([c[1], c[2]] as const) : CELESTE;
}
