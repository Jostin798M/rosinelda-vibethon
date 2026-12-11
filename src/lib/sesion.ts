/**
 * Verificación de sesión y permisos en el servidor.
 *
 * Es la defensa real: el proxy solo redirige rápido a quien no tiene
 * cookie, pero cada página y cada ruta de API vuelve a comprobar aquí la
 * sesión y el rol antes de leer o escribir datos.
 */
import "server-only";
import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { type Permiso, puede } from "./permisos";

/** Sesión actual o null. Se consulta una sola vez por petición. */
export const obtenerSesion = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

export type Sesion = NonNullable<Awaited<ReturnType<typeof obtenerSesion>>>;

/** Para páginas: sin sesión, al login. */
export async function exigirSesion(): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/ingresar");
  return sesion;
}

/** Para páginas: sin permiso, pantalla 403. */
export async function exigirPermiso(permiso: Permiso): Promise<Sesion> {
  const sesion = await exigirSesion();
  if (!puede(sesion.user.role, permiso)) forbidden();
  return sesion;
}

/**
 * Para rutas de API: devuelve la sesión, o una respuesta 401/403 lista
 * para retornar.
 */
export async function autorizarApi(
  permiso: Permiso,
): Promise<
  { sesion: Sesion; error?: never } | { sesion?: never; error: Response }
> {
  const sesion = await obtenerSesion();
  if (!sesion) {
    return {
      error: Response.json(
        { error: "Inicia sesión para continuar." },
        { status: 401 },
      ),
    };
  }
  if (!puede(sesion.user.role, permiso)) {
    return {
      error: Response.json(
        { error: "Tu rol no tiene permiso para esta acción." },
        { status: 403 },
      ),
    };
  }
  return { sesion };
}
