"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { ErrorDeNegocio } from "@/datos/errores";
import {
  esquemaContrasena,
  esquemaUsuarioEditado,
  esquemaUsuarioNuevo,
  exigirNoEsDemo,
  exigirOtroAdmin,
} from "@/datos/usuarios";
import { db } from "@/db";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { auth } from "@/lib/auth";
import { exigirPermiso } from "@/lib/sesion";

/** Los errores de Better Auth llegan en inglés: se traducen los comunes. */
function traducir(error: unknown): unknown {
  if (!(error instanceof APIError)) return error;
  const m = String(error.body?.message ?? error.message);
  if (/already exists|already in use/i.test(m))
    return new ErrorDeNegocio("Ya hay un usuario con ese correo.");
  if (/password.*(short|long)/i.test(m))
    return new ErrorDeNegocio("La contraseña lleva al menos 10 caracteres.");
  return new ErrorDeNegocio(`No se pudo guardar: ${m}`);
}

function listo(mensaje: string) {
  revalidatePath("/panel", "layout");
  return exito(mensaje);
}

export async function crearUsuarioAccion(
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("usuarios:gestionar");
  const valores = textos(formData);
  const r = esquemaUsuarioNuevo.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    await auth.api.createUser({
      body: {
        email: r.data.correo,
        password: r.data.contrasena,
        name: r.data.nombre,
        role: r.data.rol,
        data: { image: r.data.avatar, emailVerified: true },
      },
      headers: await headers(),
    });
  } catch (error) {
    // No se devuelve la contraseña al formulario.
    const { contrasena: _, ...sinClave } = valores;
    return fallo(traducir(error), sinClave);
  }
  return listo(`${r.data.nombre} ya puede entrar al panel.`);
}

export async function editarUsuarioAccion(
  id: string,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("usuarios:gestionar");
  const valores = textos(formData);
  const r = esquemaUsuarioEditado.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    const actual = await auth.api.getUser({
      query: { id },
      headers: await headers(),
    });
    if (actual.role !== r.data.rol) {
      await exigirNoEsDemo(db, id);
      if (id === user.id)
        throw new ErrorDeNegocio("No puedes cambiar tu propio rol.");
      if (actual.role === "admin") await exigirOtroAdmin(db, id);
      await auth.api.setRole({
        body: { userId: id, role: r.data.rol },
        headers: await headers(),
      });
    }
    await auth.api.adminUpdateUser({
      body: { userId: id, data: { name: r.data.nombre, image: r.data.avatar } },
      headers: await headers(),
    });
  } catch (error) {
    return fallo(traducir(error), valores);
  }
  return listo("Cambios guardados.");
}

export async function cambiarContrasenaAccion(
  id: string,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("usuarios:gestionar");
  const r = esquemaContrasena.safeParse(textos(formData));
  if (!r.success) return falloDeValidacion(r.error, {});
  try {
    await exigirNoEsDemo(db, id);
    await auth.api.setUserPassword({
      body: { userId: id, newPassword: r.data.contrasena },
      headers: await headers(),
    });
    // Que tenga que entrar de nuevo con la contraseña nueva.
    await auth.api.revokeUserSessions({
      body: { userId: id },
      headers: await headers(),
    });
  } catch (error) {
    return fallo(traducir(error));
  }
  return listo("Contraseña cambiada. Sus sesiones abiertas se cerraron.");
}

/** Desactivar: no puede entrar y se cierran sus sesiones. */
export async function cambiarActivoAccion(
  id: string,
  activo: boolean,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("usuarios:gestionar");
  try {
    await exigirNoEsDemo(db, id);
    if (activo) {
      await auth.api.unbanUser({
        body: { userId: id },
        headers: await headers(),
      });
    } else {
      if (id === user.id)
        throw new ErrorDeNegocio("No puedes desactivarte a ti mismo.");
      await exigirOtroAdmin(db, id);
      await auth.api.banUser({
        body: { userId: id, banReason: "Desactivado por administración" },
        headers: await headers(),
      });
    }
  } catch (error) {
    return fallo(traducir(error));
  }
  return listo(activo ? "Usuario activo de nuevo." : "Usuario desactivado.");
}
