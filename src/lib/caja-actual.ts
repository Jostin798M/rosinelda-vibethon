/**
 * En qué caja está trabajando el cajero que inició sesión. Se guarda en
 * la base (puesto_caja), no en el dispositivo: así se sabe quién atiende
 * cada caja y dos cajeros pueden intercambiarse.
 */
import "server-only";
import { puestoDe } from "@/datos/cajas";
import { ErrorDeNegocio } from "@/datos/errores";
import { db } from "@/db";
import { obtenerSesion } from "./sesion";

/** El turno abierto donde está el cajero actual, o null. */
export async function turnoActual() {
  const sesion = await obtenerSesion();
  if (!sesion) return null;
  const p = await puestoDe(db, sesion.user.id);
  return p ? { id: p.turnoId, cajaId: p.cajaId, caja: p.caja } : null;
}

/** Para cobrar: debe estar en una caja abierta. */
export async function exigirTurnoActual() {
  const t = await turnoActual();
  if (!t)
    throw new ErrorDeNegocio(
      "Elige en qué caja estás y ábrela antes de cobrar.",
    );
  return t;
}
