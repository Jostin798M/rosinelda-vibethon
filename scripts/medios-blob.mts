/**
 * Lee lo que hay en Vercel Blob y lo traduce a URLs por slug.
 * Las rutas dentro de Blob las define scripts/subir-medios.mts.
 */
import { list } from "@vercel/blob";
import type { Medios } from "../src/db/semilla/cargar.ts";

export const CARPETAS = {
  imagen: "productos/",
  video: "videos/",
  poster: "posters/",
  arteRedes: "redes/",
  sitio: "sitio/",
  /** Fotos de licencia libre (Wikimedia Commons), ver docs/creditos-fotos.md. */
  libre: "libres/",
  /** Recortes del armador de helados de la caja (bases, bolas, toppings). */
  armador: "armador/",
} as const;

async function listarTodo(prefijo: string) {
  const urls = new Map<string, string>();
  let cursor: string | undefined;
  do {
    const pagina = await list({ prefix: prefijo, cursor, limit: 1000 });
    for (const b of pagina.blobs) {
      // productos/copa-rosinelda.webp → copa-rosinelda
      const slug = b.pathname.slice(prefijo.length).replace(/\.[^.]+$/, "");
      urls.set(slug, b.url);
    }
    cursor = pagina.hasMore ? pagina.cursor : undefined;
  } while (cursor);
  return urls;
}

export async function mediosDesdeBlob(): Promise<Medios> {
  const [imagenes, videos, artes, sitio, libres] = await Promise.all([
    listarTodo(CARPETAS.imagen),
    listarTodo(CARPETAS.video),
    listarTodo(CARPETAS.arteRedes),
    listarTodo(CARPETAS.sitio),
    listarTodo(CARPETAS.libre),
  ]);
  console.log(
    `Blob: ${imagenes.size} fotos, ${libres.size} fotos libres, ${videos.size} videos, ${artes.size} artes de redes.`,
  );
  return {
    imagen: (slug) => imagenes.get(slug) ?? null,
    video: (slug) => videos.get(slug) ?? null,
    arteRedes: (slug) => artes.get(slug) ?? null,
    elemento: (slug) => sitio.get(slug) ?? null,
    libre: (slug) => libres.get(slug) ?? null,
  };
}
