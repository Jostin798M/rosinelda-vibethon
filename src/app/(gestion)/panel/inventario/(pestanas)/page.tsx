import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { ProductosDisponibles } from "./productos-disponibles";

async function Contenido() {
  await exigirPermiso("inventario:consultar");
  return (
    <ProductosDisponibles productos={await disponibilidadDeProductos(db)} />
  );
}

const ESQUELETO = ["a", "b", "c", "d", "e", "f", "g", "h"];

function Cargando() {
  return (
    <div
      aria-hidden
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
    >
      {ESQUELETO.map((clave) => (
        <div
          key={clave}
          className="aspect-[4/5] animate-pulse rounded-2xl bg-crema-300/60"
        />
      ))}
    </div>
  );
}

/** Pestaña Productos: la ven todos los roles. */
export default function InventarioProductos() {
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <Suspense fallback={<Cargando />}>
          <Contenido />
        </Suspense>
      </div>
    </Escena>
  );
}
