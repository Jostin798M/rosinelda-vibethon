/**
 * pnpm db:semilla [--forzar] [--sin-historial]
 *
 * Borra los datos y carga la demostración, con unas dos semanas de ventas
 * para el panel de gestión (--sin-historial para omitirlas). En una base remota (Turso) pide
 * --forzar, para no borrar producción por accidente.
 *
 * Si hay BLOB_READ_WRITE_TOKEN, enlaza las fotos y videos ya subidos a
 * Vercel Blob (ver scripts/subir-medios.mts).
 */
import { crearDb, urlDesdeEntorno } from "../src/db/conexion.ts";
import { cargarSemilla, SIN_MEDIOS } from "../src/db/semilla/cargar.ts";
import { cargarHistorial } from "../src/db/semilla/historial.ts";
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
const db = crearDb(url, authToken);
const resumen = await cargarSemilla(db, medios);
console.table(resumen);
if (!process.argv.includes("--sin-historial")) {
  const comprobanteUrl = medios.elemento("comprobante-demo");
  if (!comprobanteUrl)
    console.warn(
      "Sin la foto sitio/comprobante-demo en Blob: el historial no tendrá transferencias.",
    );
  console.log("Historial de ventas:");
  const historial = await cargarHistorial(db, {
    comprobanteUrl,
    alAvanzar: (dia, ventas) => console.log(`  ${dia}: ${ventas} ventas`),
  });
  console.table(historial);
}
console.log(`Listo en ${Math.round(performance.now() - inicio)} ms.`);
