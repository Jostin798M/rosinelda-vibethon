/**
 * pnpm medios:subir
 *
 * Sube a Vercel Blob las fotos y videos optimizados que viven FUERA del
 * repositorio, en la carpeta de marca (por defecto ../../marca). Así el
 * repo solo tiene código y la app sirve las imágenes desde Blob.
 *
 * Es seguro repetirlo: sobrescribe con el mismo nombre y omite los
 * archivos que ya están con el mismo tamaño.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { list, put } from "@vercel/blob";
import { CARPETAS } from "./medios-blob.mts";

if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("Falta BLOB_READ_WRITE_TOKEN en .env.local (vercel env pull).");
  process.exit(1);
}

const MARCA = resolve(process.env.MARCA_DIR ?? "../../marca");

const TIPOS: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".ttf": "font/ttf",
};

/** [carpeta local dentro de marca/, carpeta en Blob, filtro de archivos] */
const ORIGENES: [string, string, (nombre: string) => boolean][] = [
  ["fotos/web", CARPETAS.imagen, (n) => n.endsWith(".webp")],
  ["videos/web/por-producto", CARPETAS.video, (n) => n.endsWith(".mp4")],
  [
    "videos/web/por-producto",
    CARPETAS.poster,
    (n) => n.endsWith("-poster.webp"),
  ],
  ["artes-redes/web", CARPETAS.arteRedes, (n) => n.endsWith(".webp")],
  // Fotos de licencia libre (Wikimedia Commons), ver docs/creditos-fotos.md.
  ["fotos/libres", CARPETAS.libre, (n) => n.endsWith(".webp")],
  // Recortes del armador: generados con IA (Canva) y recortados aquí.
  ["elementos/armador/web", CARPETAS.armador, (n) => n.endsWith(".webp")],
  ["videos/web", CARPETAS.sitio, (n) => n.endsWith(".mp4")],
  // Recorte de Fraunces para la imagen al compartir (licencia OFL).
  ["fuentes/web", CARPETAS.sitio, (n) => n.endsWith(".ttf")],
  [
    "logo/web",
    CARPETAS.sitio,
    (n) => n.endsWith(".png") || n.endsWith(".webp"),
  ],
  [
    "elementos/web",
    CARPETAS.sitio,
    (n) => n.endsWith(".webp") || n.endsWith(".png"),
  ],
];

const existentes = new Map<string, number>();
let cursor: string | undefined;
do {
  const pagina = await list({ cursor, limit: 1000 });
  for (const b of pagina.blobs) existentes.set(b.pathname, b.size);
  cursor = pagina.hasMore ? pagina.cursor : undefined;
} while (cursor);

let subidos = 0;
let omitidos = 0;
for (const [local, destino, filtro] of ORIGENES) {
  const carpeta = join(MARCA, local);
  const nombres = await readdir(carpeta).catch(() => {
    console.warn(`No existe ${carpeta}, se omite.`);
    return [] as string[];
  });
  for (const nombre of nombres.filter(filtro)) {
    const ruta = join(carpeta, nombre);
    // Los pósters se guardan sin el sufijo: posters/copa-amor.webp
    const pathname = destino + nombre.replace(/-poster(\.webp)$/, "$1");
    const { size } = await stat(ruta);
    if (existentes.get(pathname) === size) {
      omitidos++;
      continue;
    }
    const extension = nombre.slice(nombre.lastIndexOf("."));
    await put(pathname, await readFile(ruta), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: TIPOS[extension],
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    subidos++;
    console.log(`↑ ${pathname} (${Math.round(size / 1024)} KB)`);
  }
}
console.log(`Subidos: ${subidos}. Sin cambios: ${omitidos}.`);
