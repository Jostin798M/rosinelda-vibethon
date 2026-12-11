/**
 * Cuentas bancarias del local para recibir transferencias. Administración
 * las crea, edita, pausa y quita; caja solo ve las activas al cobrar.
 */
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { DbOTx } from "@/db/conexion";
import { cuentaBancaria } from "@/db/esquema";
import { BANCOS, TIPOS_CUENTA } from "@/lib/bancos";
import { ErrorDeNegocio } from "./errores";

/** Valida el formulario. Todo llega como texto. */
export const esquemaCuenta = z.object({
  banco: z.enum(
    BANCOS.map((b) => b.slug) as [string, ...string[]],
    "Elige el banco.",
  ),
  tipo: z.enum(TIPOS_CUENTA, "Elige si es de ahorros o corriente."),
  numero: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine(
      (v) => /^\d{5,20}$/.test(v),
      "El número de cuenta lleva de 5 a 20 dígitos.",
    ),
  titular: z
    .string()
    .trim()
    .min(3, "Escribe a nombre de quién está la cuenta.")
    .max(120),
  identificacion: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine(
      (v) => /^(\d{10}|\d{13})$/.test(v),
      "La cédula tiene 10 dígitos y el RUC 13.",
    ),
  correo: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || z.email().safeParse(v).success,
      "El correo no es válido.",
    )
    .transform((v) => v || null),
  activa: z
    .string()
    .optional()
    .transform((v) => v === "on"),
});

export type DatosCuenta = z.infer<typeof esquemaCuenta>;

export async function listarCuentas(
  db: DbOTx,
  { soloActivas = false }: { soloActivas?: boolean } = {},
) {
  return db
    .select()
    .from(cuentaBancaria)
    .where(soloActivas ? eq(cuentaBancaria.activa, true) : undefined)
    .orderBy(asc(cuentaBancaria.orden), asc(cuentaBancaria.id));
}

export type CuentaBancaria = Awaited<ReturnType<typeof listarCuentas>>[number];

export async function crearCuenta(db: DbOTx, datos: DatosCuenta) {
  // Las nuevas van al final.
  const [ultima] = await db
    .select({ orden: sql<number>`coalesce(max(${cuentaBancaria.orden}), 0)` })
    .from(cuentaBancaria);
  const [c] = await db
    .insert(cuentaBancaria)
    .values({ ...datos, orden: Number(ultima?.orden ?? 0) + 1 })
    .returning({ id: cuentaBancaria.id });
  return c.id;
}

export async function actualizarCuenta(
  db: DbOTx,
  id: number,
  datos: DatosCuenta,
) {
  const r = await db
    .update(cuentaBancaria)
    .set(datos)
    .where(eq(cuentaBancaria.id, id))
    .returning({ id: cuentaBancaria.id });
  if (!r.length) throw new ErrorDeNegocio("Esa cuenta ya no existe.");
}

export async function quitarCuenta(db: DbOTx, id: number) {
  await db.delete(cuentaBancaria).where(eq(cuentaBancaria.id, id));
}
