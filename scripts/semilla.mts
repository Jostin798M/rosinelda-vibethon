/**
 * pnpm db:semilla [--forzar]
 *
 * Borra los datos y carga la demostración. En una base remota (Turso) pide
 * --forzar, para no borrar producción por accidente.
 *
 * Si hay BLOB_READ_WRITE_TOKEN, enlaza las fotos y videos ya subidos a
 * Vercel Blob (ver scripts/subir-medios.mts).
 */
import { crearDb, urlDesdeEntorno } from "../src/db/conexion.ts";
import { cargarSemilla, SIN_MEDIOS } from "../src/db/semilla/cargar.ts";
import { mediosDesdeBlob } from "./medios-blob.mts";

const { url, authToken } = urlDesdeEntorno();
const esRemota = !url.startsWith("file:");

if (esRemota && !process.argv.includes("--forzar")) {
  console.error(
    `La base es remota (${new URL(url.replace(/^libsql:/, "https:")).host}).\n` +
      "Esto BORRA todos sus datos. Si estás seguro: pnpm db:semilla --forzar",
  );
  process.exit(1);
}

const medios = process.env.BLOB_READ_WRITE_TOKEN
  ? await mediosDesdeBlob()
  : SIN_MEDIOS;
if (medios === SIN_MEDIOS)
  console.warn("Sin BLOB_READ_WRITE_TOKEN: los productos quedan sin foto.");

const inicio = performance.now();
const resumen = await cargarSemilla(crearDb(url, authToken), medios);
console.table(resumen);
console.log(`Listo en ${Math.round(performance.now() - inicio)} ms.`);
