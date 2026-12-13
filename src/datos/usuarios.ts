/**
 * Usuarios del panel. Crear, cambiar rol, contraseña y desactivar pasa
 * por Better Auth (complemento admin), que guarda la contraseña cifrada y
 * cierra las sesiones de quien se desactiva. Aquí van la lectura, las
 * validaciones y las reglas propias del local.
 */
import { and, asc, count, eq, isNull, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { AVATARES } from "@/components/usuarios/avatar";
import type { DbOTx } from "@/db/conexion";
import { caja, puestoCaja, ROLES, turnoCaja, usuario } from "@/db/esquema";
import { ErrorDeNegocio } from "./errores";

const avatar = z
  .string()
  .optional()
  .transform((v) => (AVATARES.some((a) => a.slug === v) ? v : null));

const nombre = z
  .string()
  .trim()
  .min(3, "Escribe nombre y apellido.")
  .max(60, "Máximo 60 letras.");

export const esquemaUsuarioNuevo = z.object({
  nombre,
  correo: z.email("El correo no es válido.").trim().toLowerCase(),
  contrasena: z
    .string()
    .min(10, "La contraseña lleva al menos 10 caracteres.")
    .max(128),
  rol: z.enum(ROLES, "Elige el rol."),
  avatar,
});

export const esquemaUsuarioEditado = z.object({
  nombre,
  rol: z.enum(ROLES, "Elige el rol."),
  avatar,
});

export const esquemaContrasena = z.object({
  contrasena: z
    .string()
    .min(10, "La contraseña lleva al menos 10 caracteres.")
    .max(128),
});

/** Todos, con su estado y la caja donde están (si están en una). */
export async function listarUsuarios(db: DbOTx) {
  return db
    .select({
      id: usuario.id,
      nombre: usuario.name,
      correo: usuario.email,
      rol: usuario.role,
      avatar: usuario.image,
      activo: sql<number>`coalesce(${usuario.banned}, 0) = 0`.mapWith(Boolean),
      creadoEn: usuario.createdAt,
      caja: caja.nombre,
    })
    .from(usuario)
    .leftJoin(puestoCaja, eq(puestoCaja.usuarioId, usuario.id))
    .leftJoin(
      turnoCaja,
      and(
        eq(turnoCaja.id, puestoCaja.turnoId),
        eq(turnoCaja.estado, "abierto"),
      ),
    )
    .leftJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .where(isNull(usuario.eliminadoEn))
    .orderBy(asc(usuario.role), asc(usuario.name));
}

export type UsuarioPanel = Awaited<ReturnType<typeof listarUsuarios>>[number];

/**
 * Siempre debe quedar al menos un administrador activo: si no, nadie
 * podría volver a entrar a Ajustes ni a Usuarios.
 */
export async function exigirOtroAdmin(db: DbOTx, usuarioId: string) {
  const [r] = await db
    .select({ n: count() })
    .from(usuario)
    .where(
      and(
        eq(usuario.role, "admin"),
        ne(usuario.id, usuarioId),
        or(isNull(usuario.banned), eq(usuario.banned, false)),
      ),
    );
  if ((r?.n ?? 0) === 0)
    throw new ErrorDeNegocio("Debe quedar al menos un administrador activo.");
}

/**
 * Las cuentas de demostración salen en el README (las bases piden dar
 * credenciales). Para que nadie deje al jurado sin entrar, no se les
 * puede cambiar la contraseña, el rol ni el estado, ni borrarlas.
 */
export const CUENTAS_DEMO = new Set([
  "admin@rosinelda.test",
  "caja@rosinelda.test",
  "caja2@rosinelda.test",
]);

export async function exigirNoEsDemo(db: DbOTx, usuarioId: string) {
  const [u] = await db
    .select({ correo: usuario.email })
    .from(usuario)
    .where(eq(usuario.id, usuarioId));
  if (u && CUENTAS_DEMO.has(u.correo))
    throw new ErrorDeNegocio(
      "Es una cuenta de demostración: su contraseña, rol y estado no se pueden cambiar, y no se puede borrar.",
    );
}
