"use server";

import { revalidatePath } from "next/cache";
import { avisosPendientes, marcarAvisosVistos } from "@/datos/avisos";
import { db } from "@/db";
import { puede } from "@/lib/permisos";
import { obtenerSesion } from "@/lib/sesion";

/** La campana pregunta cada tanto si hay avisos nuevos. */
export async function avisosAccion() {
  const sesion = await obtenerSesion();
  if (!sesion || !puede(sesion.user.role, "avisos:ver")) return null;
  return avisosPendientes(db);
}

/** Visto uno (con id) o todos. Devuelve lo que queda pendiente. */
export async function marcarVistoAccion(id?: number) {
  const sesion = await obtenerSesion();
  if (!sesion || !puede(sesion.user.role, "avisos:ver")) return null;
  await marcarAvisosVistos(db, sesion.user.id, id);
  revalidatePath("/panel");
  return avisosPendientes(db);
}
