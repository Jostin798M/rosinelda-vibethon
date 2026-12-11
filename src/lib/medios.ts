/**
 * Fotos, videos y logos viven en Vercel Blob, no en el repositorio.
 * MEDIOS_URL es la URL pública del almacenamiento (no es secreta).
 */
export const MEDIOS_URL = process.env.MEDIOS_URL ?? "";

/** urlMedio("sitio/logo-insignia.png") → https://….blob.vercel-storage.com/sitio/logo-insignia.png */
export function urlMedio(ruta: string) {
  if (!MEDIOS_URL)
    throw new Error("Falta MEDIOS_URL en las variables de entorno.");
  return `${MEDIOS_URL}/${ruta}`;
}
