"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  asignarRecurso,
  borrarRecurso,
  registrarRecurso,
} from "@/datos/recursos";
import { db } from "@/db";
import { TIPOS_RECURSO } from "@/db/esquema";
import { type EstadoAccion, exito, fallo } from "@/lib/acciones";
import { idsValidos } from "@/lib/ids";
import { LISTA_LUGARES, type Lugar } from "@/lib/recursos-sitio";
import { exigirPermiso } from "@/lib/sesion";

function refrescar() {
  revalidatePath("/panel/ajustes/recursos");
  revalidatePath("/", "layout");
}

const nuevo = z.object({
  tipo: z.enum(TIPOS_RECURSO),
  url: z.string().url(),
  nombre: z.string().min(1).max(200),
  bytes: z.number().int().positive(),
});

/** Registra en la biblioteca un archivo recién subido a Blob. */
export async function registrarRecursoAccion(entrada: unknown) {
  await exigirPermiso("ajustes:editar");
  const r = nuevo.safeParse(entrada);
  if (!r.success) return { ok: false as const, mensaje: "Archivo no válido." };
  try {
    const id = await registrarRecurso(db, r.data);
    refrescar();
    return { ok: true as const, id: id ?? null };
  } catch (error) {
    return { ok: false as const, mensaje: fallo(error).mensaje ?? "" };
  }
}

export async function asignarRecursoAccion(
  lugar: Lugar,
  recursoId: number | null,
): Promise<EstadoAccion> {
  idsValidos(recursoId);
  await exigirPermiso("ajustes:editar");
  if (!LISTA_LUGARES.includes(lugar))
    return { ok: false, mensaje: "Lugar no válido." };
  try {
    await asignarRecurso(db, lugar, recursoId);
  } catch (error) {
    return fallo(error);
  }
  refrescar();
  return exito(
    recursoId === null ? "Vuelve el original." : "Listo, ya se ve en el sitio.",
  );
}

export async function borrarRecursoAccion(id: number): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("ajustes:editar");
  try {
    await borrarRecurso(db, id);
  } catch (error) {
    return fallo(error);
  }
  refrescar();
  return exito("Archivo borrado.");
}
