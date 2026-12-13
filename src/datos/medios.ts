import "server-only";
import { del, put } from "@vercel/blob";
import { aSlug } from "@/lib/texto";
import { ErrorDeNegocio } from "./errores";

/**
 * Fotos que sube administración (insumos y productos) a Vercel Blob.
 *
 * El navegador ya las reduce a 1600 px en WebP (ver CampoImagen), así que
 * suelen pesar menos de 500 KB. Aquí se valida igual, porque una petición
 * se puede armar a mano.
 */
export const TIPOS_IMAGEN = [
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
] as const;
export const MAXIMO_IMAGEN = 3 * 1024 * 1024;

/**
 * Todo lo que se sube desde la app va bajo esta carpeta. Las fotos del
 * seed (productos/, sitio/) están en el mismo almacenamiento y las usa
 * también producción: nunca se borran desde aquí.
 */
const CARPETA_SUBIDAS = "subidas";

/** ¿Es una foto subida desde la app (y por tanto se puede borrar)? */
export function esSubida(url: string) {
  try {
    return new URL(url).pathname.startsWith(`/${CARPETA_SUBIDAS}/`);
  } catch {
    return false;
  }
}

const EXTENSION: Record<(typeof TIPOS_IMAGEN)[number], string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
};

/** La foto elegida en el formulario, o null si no se eligió ninguna. */
export function imagenDelFormulario(formData: FormData, campo = "imagen") {
  const valor = formData.get(campo);
  return valor instanceof File && valor.size > 0 ? valor : null;
}

export function validarImagen(archivo: File) {
  if (!(TIPOS_IMAGEN as readonly string[]).includes(archivo.type)) {
    throw new ErrorDeNegocio("La foto debe ser JPG, PNG, WebP o AVIF.");
  }
  if (archivo.size > MAXIMO_IMAGEN) {
    throw new ErrorDeNegocio(
      "La foto pesa más de 3 MB. Elige una más liviana.",
    );
  }
}

/** Sube la foto y devuelve su URL pública. */
export async function subirImagen(
  archivo: File,
  carpeta: "insumos" | "productos" | "comprobantes" | "publicaciones",
  nombre: string,
) {
  validarImagen(archivo);
  const extension = EXTENSION[archivo.type as keyof typeof EXTENSION];
  const ruta = `${CARPETA_SUBIDAS}/${carpeta}/${aSlug(nombre) || "foto"}-${Date.now().toString(36)}.${extension}`;
  const { url } = await put(ruta, archivo, {
    access: "public",
    contentType: archivo.type,
    // Los comprobantes son del cliente: un sufijo al azar hace que su
    // dirección no se pueda adivinar.
    addRandomSuffix: carpeta === "comprobantes",
  });
  return url;
}

/**
 * Borra una foto que se reemplazó, solo si se subió desde la app. Si
 * falla no se interrumpe nada: lo importante ya se guardó y una foto
 * huérfana no afecta a la app.
 */
export async function borrarImagen(url: string | null) {
  if (!url || !esSubida(url)) return;
  try {
    await del(url);
  } catch {
    // Se ignora a propósito (ver arriba).
  }
}
