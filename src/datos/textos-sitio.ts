import { inArray } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { textoSitio } from "@/db/esquema";
import {
  CLAVES,
  type ClaveTexto,
  TEXTOS,
  type Textos,
} from "@/lib/textos-sitio";

export * from "@/lib/textos-sitio";

/** Todos los textos: lo guardado, o el original si no se cambió. */
export async function textosDelSitio(db: DbOTx): Promise<Textos> {
  const filas = await db.select().from(textoSitio);
  const guardados = new Map(filas.map((f) => [f.clave, f.valor]));
  return Object.fromEntries(
    CLAVES.map((c) => [c, guardados.get(c) ?? TEXTOS[c].porDefecto]),
  ) as Textos;
}

/** Solo lo que se cambió (para el formulario: vacío = original). */
export async function textosCambiados(db: DbOTx) {
  const filas = await db.select().from(textoSitio);
  return Object.fromEntries(filas.map((f) => [f.clave, f.valor])) as Partial<
    Record<ClaveTexto, string>
  >;
}

/**
 * Guarda los textos de un grupo. Si un texto queda vacío o igual al
 * original, se borra de la base y vuelve el original.
 */
export async function guardarTextos(
  db: DbOTx,
  valores: Partial<Record<ClaveTexto, string>>,
) {
  const borrar: string[] = [];
  for (const [clave, valor] of Object.entries(valores) as [
    ClaveTexto,
    string,
  ][]) {
    const limpio = valor.replace(/\r\n/g, "\n").trim();
    if (!limpio || limpio === TEXTOS[clave].porDefecto) {
      borrar.push(clave);
      continue;
    }
    await db
      .insert(textoSitio)
      .values({ clave, valor: limpio })
      .onConflictDoUpdate({
        target: textoSitio.clave,
        set: { valor: limpio, actualizadoEn: new Date() },
      });
  }
  if (borrar.length > 0)
    await db.delete(textoSitio).where(inArray(textoSitio.clave, borrar));
}
