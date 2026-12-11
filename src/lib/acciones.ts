/**
 * Respuesta común de las Server Actions de los formularios del panel.
 *
 * - `errores`: mensajes por campo, para mostrarlos junto a cada uno.
 * - `mensaje`: aviso general (éxito o error).
 * - `valores`: lo que se escribió, para no borrar el formulario si falla.
 */
import type { z } from "zod";
import { ErrorDeNegocio } from "@/datos/errores";

export type EstadoAccion = {
  ok?: boolean;
  mensaje?: string;
  errores?: Record<string, string>;
  valores?: Record<string, string>;
  /** Cambia en cada respuesta, para repetir la animación del aviso. */
  vez?: number;
};

export const ESTADO_INICIAL: EstadoAccion = {};

export function exito(mensaje: string): EstadoAccion {
  return { ok: true, mensaje, vez: Date.now() };
}

/** Convierte cualquier error en un mensaje apto para la pantalla. */
export function fallo(
  error: unknown,
  valores?: Record<string, string>,
): EstadoAccion {
  if (error instanceof ErrorDeNegocio)
    return { ok: false, mensaje: error.message, valores, vez: Date.now() };
  console.error(error);
  return {
    ok: false,
    mensaje:
      "No se pudo guardar por un problema del servidor. Intenta de nuevo en un momento.",
    valores,
    vez: Date.now(),
  };
}

/** Errores de Zod agrupados por campo (el primero de cada uno). */
export function falloDeValidacion(
  error: z.ZodError,
  valores: Record<string, string>,
): EstadoAccion {
  const errores: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? "");
    errores[campo] ??= issue.message;
  }
  return {
    ok: false,
    mensaje: "Revisa los campos marcados.",
    errores,
    valores,
    vez: Date.now(),
  };
}

/** Los campos de texto de un FormData como objeto. */
export function textos(formData: FormData): Record<string, string> {
  const salida: Record<string, string> = {};
  for (const [clave, valor] of formData) {
    if (typeof valor === "string" && !clave.startsWith("$"))
      salida[clave] = valor;
  }
  return salida;
}
