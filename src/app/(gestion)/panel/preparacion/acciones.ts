"use server";

import { z } from "zod";
import {
  devolverAPendiente,
  marcarLista,
  ordenesEnPantalla,
} from "@/datos/preparacion";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";

const id = z.number().int().positive();

/** Lo que muestra la pantalla; la pantalla lo pide cada pocos segundos. */
export async function ordenesAccion() {
  await exigirPermiso("preparacion:ver");
  return ordenesEnPantalla(db);
}

export async function listaAccion(ordenId: number) {
  const { user } = await exigirPermiso("preparacion:ver");
  await marcarLista(db, id.parse(ordenId), user.id);
  return ordenesEnPantalla(db);
}

export async function devolverAccion(ordenId: number) {
  await exigirPermiso("preparacion:ver");
  await devolverAPendiente(db, id.parse(ordenId));
  return ordenesEnPantalla(db);
}
