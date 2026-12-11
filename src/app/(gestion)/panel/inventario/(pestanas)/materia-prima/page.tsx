import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { TarjetasInsumos } from "./tarjetas-insumos";

export const metadata = { title: "Materia prima" };

async function Contenido() {
  await exigirPermiso("insumos:consultar");
  return <TarjetasInsumos insumos={await listarInsumos(db)} />;
}

/** Pestaña Materia prima: solo administración. */
export default function MateriaPrima() {
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <Suspense
          fallback={
            <div
              aria-hidden
              className="h-96 animate-pulse rounded-2xl bg-crema-300/60"
            />
          }
        >
          <Contenido />
        </Suspense>
      </div>
    </Escena>
  );
}
