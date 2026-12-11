/**
 * En qué caja está trabajando este dispositivo. Se guarda en una cookie:
 * cada computador o celular recuerda su caja, y el cajero la cambia
 * cuando se pasa a otra.
 */
import "server-only";
import { cookies } from "next/headers";
import { turnoAbierto } from "@/datos/cajas";
import { ErrorDeNegocio } from "@/datos/errores";
import { db } from "@/db";

const COOKIE = "rosinelda-caja";

export async function leerCajaActual(): Promise<number | null> {
  const valor = Number((await cookies()).get(COOKIE)?.value);
  return Number.isInteger(valor) && valor > 0 ? valor : null;
}

export async function fijarCajaActual(cajaId: number) {
  (await cookies()).set(COOKIE, String(cajaId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** El turno abierto de la caja de este dispositivo, o null. */
export async function turnoActual() {
  const cajaId = await leerCajaActual();
  return cajaId ? turnoAbierto(db, cajaId) : null;
}

/** Para cobrar: debe haber una caja elegida y abierta. */
export async function exigirTurnoActual() {
  const t = await turnoActual();
  if (!t)
    throw new ErrorDeNegocio(
      "Elige en qué caja estás y ábrela antes de cobrar.",
    );
  return t;
}
