"use server";

import { z } from "zod";
import {
  devolverAPendiente,
  marcarEntregada,
  marcarLista,
  ordenesEnPantalla,
} from "@/datos/preparacion";
import { db } from "@/db";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso } from "@/lib/sesion";

const id = z.number().int().positive();

export async function listaAccion(ordenId: number) {
  idsValidos(ordenId);
  const { user } = await exigirPermiso("preparacion:ver");
  await marcarLista(db, id.parse(ordenId), user.id);
  return ordenesEnPantalla(db);
}

export async function devolverAccion(ordenId: number) {
  idsValidos(ordenId);
  await exigirPermiso("preparacion:ver");
  await devolverAPendiente(db, id.parse(ordenId));
  return ordenesEnPantalla(db);
}

export async function entregadaAccion(ordenId: number) {
  idsValidos(ordenId);
  await exigirPermiso("preparacion:ver");
  await marcarEntregada(db, id.parse(ordenId));
  return ordenesEnPantalla(db);
}
