import Link from "next/link";
import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR } from "@/components/movimiento/tipos";
import { listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { ListaInsumos } from "./lista-insumos";

export const metadata = { title: "Inventario" };

async function Encabezado() {
  const { user } = await exigirPermiso("inventario:consultar");
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl">Inventario</h1>
        <p className="mt-2 text-chocolate-600">
          Lo que hay en bodega. Cada venta descuenta los insumos de su receta.
        </p>
      </div>
      {puede(user.role, "inventario:editar") && (
        <Link
          href="/panel/inventario/nuevo"
          transitionTypes={AVANZAR}
          className="rounded-full bg-fucsia-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-fucsia"
        >
          Nuevo insumo
        </Link>
      )}
    </div>
  );
}

async function Lista() {
  await exigirPermiso("inventario:consultar");
  return <ListaInsumos insumos={await listarInsumos(db)} />;
}

export default function Inventario() {
  return (
    <Escena>
      <section className="max-w-4xl">
        <div className="entrada">
          <Suspense
            fallback={
              <div
                aria-hidden
                className="mb-8 h-20 w-80 animate-pulse rounded-2xl bg-crema-300/60"
              />
            }
          >
            <Encabezado />
          </Suspense>
        </div>
        <Suspense
          fallback={
            <div
              aria-hidden
              className="h-96 animate-pulse rounded-2xl bg-crema-300/60"
            />
          }
        >
          <Lista />
        </Suspense>
      </section>
    </Escena>
  );
}
