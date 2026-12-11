"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  crearInsumo,
  editarInsumo,
  registrarAjuste,
  registrarIngreso,
} from "@/datos/inventario";
import { db } from "@/db";
import { TIPOS_INSUMO, UNIDADES } from "@/db/esquema";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { exigirPermiso } from "@/lib/sesion";

const entero = (mensaje: string, minimo = 0) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, mensaje)
    .transform(Number)
    .refine((n) => Number.isSafeInteger(n) && n >= minimo, mensaje);

const capacidad = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    if (!/^\d+$/.test(v) || Number(v) <= 0) {
      ctx.addIssue({
        code: "custom",
        message: "Escribe un número entero mayor que cero, o déjalo vacío.",
      });
      return z.NEVER;
    }
    return Number(v);
  });

const tipo = z.enum(TIPOS_INSUMO, { message: "Elige el tipo." });

const esquemaNuevo = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del insumo.").max(80),
  unidad: z.enum(UNIDADES, { message: "Elige la unidad." }),
  tipo,
  capacidad,
  stockMinimo: entero("Escribe un número entero, cero o mayor."),
  stockInicial: entero("Escribe un número entero, cero o mayor."),
});

const esquemaEdicion = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del insumo.").max(80),
  tipo,
  capacidad,
  stockMinimo: entero("Escribe un número entero, cero o mayor."),
});

const esquemaIngreso = z.object({
  cantidad: entero("Escribe cuánto llegó: un número entero mayor que cero.", 1),
  nota: z.string().trim().max(200),
});

const esquemaAjuste = z.object({
  stockContado: entero(
    "Escribe lo que contaste: un número entero, cero o mayor.",
  ),
  nota: z.string().trim().min(1, "Escribe el motivo del ajuste.").max(200),
});

function refrescar() {
  revalidatePath("/panel", "layout");
}

export async function crearInsumoAccion(
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaNuevo.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  let id: number;
  try {
    id = await crearInsumo(db, r.data, user.id);
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  redirect(`/panel/inventario/${id}`);
}

export async function editarInsumoAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaEdicion.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    await editarInsumo(db, id, {
      ...r.data,
      activo: formData.get("activo") === "on",
    });
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito("Cambios guardados.");
}

export async function ingresoAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaIngreso.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    await registrarIngreso(db, { insumoId: id, ...r.data }, user.id);
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito("Ingreso registrado.");
}

export async function ajusteAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaAjuste.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    await registrarAjuste(db, { insumoId: id, ...r.data }, user.id);
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito("Ajuste registrado.");
}
