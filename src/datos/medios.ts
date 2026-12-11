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
  carpeta: "insumos" | "productos",
  nombre: string,
) {
  validarImagen(archivo);
  const extension = EXTENSION[archivo.type as keyof typeof EXTENSION];
  const ruta = `${carpeta}/${aSlug(nombre) || "foto"}-${Date.now().toString(36)}.${extension}`;
  const { url } = await put(ruta, archivo, {
    access: "public",
    contentType: archivo.type,
    addRandomSuffix: false,
  });
  return url;
}

/**
 * Borra una foto que se reemplazó. Si falla no se interrumpe nada: lo
 * importante ya se guardó y una foto huérfana no afecta a la app.
 */
export async function borrarImagen(url: string | null) {
  if (!url) return;
  try {
    await del(url);
  } catch {
    // Se ignora a propósito (ver arriba).
  }
}
