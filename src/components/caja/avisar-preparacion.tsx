"use client";

import { useEffect } from "react";
import { avisarNuevaOrden } from "@/lib/canal-preparacion";

/** Se pone en la factura recién cobrada: avisa a la pantalla de preparación. */
export function AvisarPreparacion() {
  useEffect(() => avisarNuevaOrden(), []);
  return null;
}
