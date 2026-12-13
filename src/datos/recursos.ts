import "server-only";
import { del } from "@vercel/blob";
import { desc, eq, like } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { recursoSitio, type TipoRecurso, textoSitio } from "@/db/esquema";
import { MEDIOS_URL } from "@/lib/medios";
import { CARPETA_RECURSOS, LUGARES, type Lugar } from "@/lib/recursos-sitio";
import { ErrorDeNegocio } from "./errores";

/**
 * Biblioteca de imágenes y videos del sitio y qué se usa en cada lugar.
 * Los archivos se suben directo del navegador a Vercel Blob (ver
 * api/recursos); aquí solo se registran y se asignan.
 */

const CLAVE = (l: Lugar) => `medio.${l}`;

/** ¿La URL es de nuestro almacenamiento y de la carpeta de recursos? */
export function esUrlDeRecurso(url: string) {
  try {
    const u = new URL(url);
    const base = new URL(MEDIOS_URL);
    return (
      u.protocol === "https:" &&
      u.hostname === base.hostname &&
      u.pathname.startsWith(`/${CARPETA_RECURSOS}/`)
    );
  } catch {
    return false;
  }
}

export function listarRecursos(db: DbOTx) {
  return db.select().from(recursoSitio).orderBy(desc(recursoSitio.id));
}

export async function registrarRecurso(
  db: DbOTx,
  r: { tipo: TipoRecurso; url: string; nombre: string; bytes: number },
) {
  if (!esUrlDeRecurso(r.url))
    throw new ErrorDeNegocio("Ese archivo no se subió desde aquí.");
  const [fila] = await db
    .insert(recursoSitio)
    .values({ ...r, nombre: r.nombre.slice(0, 120) })
    .onConflictDoNothing()
    .returning({ id: recursoSitio.id });
  return fila?.id;
}

/** Lo elegido para cada lugar (solo los que tienen algo). */
export async function mediosDelSitio(db: DbOTx) {
  const filas = await db
    .select()
    .from(textoSitio)
    .where(like(textoSitio.clave, "medio.%"));
  return Object.fromEntries(
    filas.map((f) => [f.clave.slice("medio.".length), f.valor]),
  ) as Partial<Record<Lugar, string>>;
}

/** Elige un recurso para un lugar (o lo deja como el original con null). */
export async function asignarRecurso(
  db: DbOTx,
  lugar: Lugar,
  recursoId: number | null,
) {
  if (recursoId === null) {
    await db.delete(textoSitio).where(eq(textoSitio.clave, CLAVE(lugar)));
    return;
  }
  const [r] = await db
    .select()
    .from(recursoSitio)
    .where(eq(recursoSitio.id, recursoId));
  if (!r) throw new ErrorDeNegocio("Ese archivo ya no existe.");
  if (r.tipo !== LUGARES[lugar].tipo)
    throw new ErrorDeNegocio(
      LUGARES[lugar].tipo === "video"
        ? "Aquí va un video."
        : "Aquí va una imagen.",
    );
  await db
    .insert(textoSitio)
    .values({ clave: CLAVE(lugar), valor: r.url })
    .onConflictDoUpdate({
      target: textoSitio.clave,
      set: { valor: r.url, actualizadoEn: new Date() },
    });
}

/** Borra un archivo de la biblioteca si no se está usando. */
export async function borrarRecurso(db: DbOTx, id: number) {
  const [r] = await db
    .select()
    .from(recursoSitio)
    .where(eq(recursoSitio.id, id));
  if (!r) return;
  const usados = await mediosDelSitio(db);
  if (Object.values(usados).includes(r.url))
    throw new ErrorDeNegocio(
      "Se está usando en el sitio. Cámbialo por otro antes de borrarlo.",
    );
  await db.delete(recursoSitio).where(eq(recursoSitio.id, id));
  try {
    await del(r.url);
  } catch {
    // Un archivo huérfano en Blob no afecta al sitio.
  }
}
