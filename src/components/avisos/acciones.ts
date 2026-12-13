"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { avisosPendientes, marcarAvisosVistos } from "@/datos/avisos";
import { guardarSuscripcion, quitarSuscripcion } from "@/datos/push";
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

const suscripcion = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({
    p256dh: z.string().min(10).max(200),
    auth: z.string().min(8).max(100),
  }),
});

/** Este teléfono o computador quiere recibir los avisos como notificación. */
export async function suscribirAvisosAccion(entrada: unknown) {
  const sesion = await obtenerSesion();
  if (!sesion || !puede(sesion.user.role, "avisos:ver")) return false;
  const s = suscripcion.safeParse(entrada);
  if (!s.success) return false;
  await guardarSuscripcion(db, sesion.user.id, s.data);
  return true;
}

export async function desuscribirAvisosAccion(endpoint: string) {
  const sesion = await obtenerSesion();
  if (!sesion) return false;
  await quitarSuscripcion(db, String(endpoint).slice(0, 1000));
  return true;
}
