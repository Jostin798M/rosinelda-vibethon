import { Escena } from "@/components/movimiento/escena";
import { ordenesEnPantalla } from "@/datos/preparacion";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { Tablero } from "./tablero";

export const metadata = { title: "Preparación" };

export default async function Preparacion() {
  await exigirPermiso("preparacion:ver");
  const inicial = await ordenesEnPantalla(db);
  return (
    <Escena>
      <Tablero inicial={inicial} />
    </Escena>
  );
}
