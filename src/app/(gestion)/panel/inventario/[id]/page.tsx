import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { historialDeInsumo, obtenerInsumo } from "@/datos/inventario";
import { db } from "@/db";
import type { TipoMovimiento } from "@/db/esquema";
import { formatearCantidad, NOMBRE_TIPO } from "@/lib/cantidades";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { ajusteAccion, editarInsumoAccion, ingresoAccion } from "../acciones";
import {
  FormularioAjuste,
  FormularioEdicion,
  FormularioIngreso,
} from "../formularios-insumo";
import { estadoStock, Nivel } from "../nivel";

export const metadata = { title: "Insumo" };

const TIPO: Record<TipoMovimiento, string> = {
  ingreso: "Ingreso",
  venta: "Venta",
  anulacion: "Anulación",
  ajuste: "Ajuste",
};

const fecha = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await exigirPermiso("insumos:consultar");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const [insumo, movimientos] = await Promise.all([
    obtenerInsumo(db, id),
    historialDeInsumo(db, id),
  ]);
  if (!insumo) notFound();
  const editable = puede(user.role, "inventario:editar");
  const estado = estadoStock(insumo.stockActual, insumo.stockMinimo);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-8">
        <header className="entrada">
          <p className="text-sm font-semibold text-chocolate-600">
            {NOMBRE_TIPO[insumo.tipo]}
          </p>
          <h1 className="text-4xl">{insumo.nombre}</h1>
          <p className="mt-4 font-titulo text-5xl tabular-nums">
            {formatearCantidad(insumo.stockActual, insumo.unidad)}
            {insumo.capacidad && (
              <span className="font-sans text-lg text-chocolate-600">
                {" "}
                de {formatearCantidad(insumo.capacidad, insumo.unidad)}
              </span>
            )}
          </p>
          <div className="mt-3 max-w-sm">
            <Nivel
              actual={insumo.stockActual}
              minimo={insumo.stockMinimo}
              capacidad={insumo.capacidad}
              grueso
            />
          </div>
          <p className="mt-2 text-sm text-chocolate-600">
            Mínimo {formatearCantidad(insumo.stockMinimo, insumo.unidad)}
            {estado === "bajo" && (
              <span className="font-semibold text-fucsia-700">
                {" "}
                · Hay que reponer
              </span>
            )}
            {!insumo.activo && " · Inactivo"}
          </p>
        </header>

        <section className="entrada [--paso:1]">
          <h2 className="mb-3 text-2xl">Historial</h2>
          {movimientos.length === 0 ? (
            <p className="text-chocolate-600">Todavía no hay movimientos.</p>
          ) : (
            <ol className="divide-y divide-chocolate/10 rounded-2xl border border-chocolate/10 bg-white">
              {movimientos.map((m) => (
                <li
                  key={m.id}
                  className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 px-5 py-3"
                >
                  <span className="font-semibold">
                    {TIPO[m.tipo]}
                    {m.ventaId && (
                      <span className="font-normal text-chocolate-600">
                        {" "}
                        · venta #{m.ventaId}
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-right font-semibold tabular-nums ${m.cantidad > 0 ? "text-verde" : "text-fucsia-700"}`}
                  >
                    {m.cantidad > 0 ? "+" : ""}
                    {formatearCantidad(m.cantidad, insumo.unidad)}
                  </span>
                  <span className="text-sm text-chocolate-600">
                    {fecha.format(m.creadoEn)}
                    {m.usuario && ` · ${m.usuario}`}
                    {m.nota && ` · ${m.nota}`}
                  </span>
                  <span className="text-right text-sm text-chocolate-600 tabular-nums">
                    quedó {formatearCantidad(m.stockResultante, insumo.unidad)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {editable && (
        <aside className="entrada space-y-4 [--paso:2]">
          <FormularioIngreso
            accion={ingresoAccion.bind(null, id)}
            unidad={insumo.unidad}
          />
          <FormularioAjuste
            accion={ajusteAccion.bind(null, id)}
            unidad={insumo.unidad}
            actual={insumo.stockActual}
          />
          <FormularioEdicion
            accion={editarInsumoAccion.bind(null, id)}
            unidad={insumo.unidad}
            valores={{
              nombre: insumo.nombre,
              tipo: insumo.tipo,
              stockMinimo: insumo.stockMinimo,
              capacidad: insumo.capacidad,
              activo: insumo.activo,
            }}
          />
        </aside>
      )}
    </div>
  );
}

export default function PaginaInsumo({
  params,
}: PageProps<"/panel/inventario/[id]">) {
  return (
    <Escena>
      <section className="max-w-6xl">
        <Link
          href="/panel/inventario/materia-prima"
          transitionTypes={VOLVER}
          className="entrada mb-6 inline-block text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline"
        >
          ← Materia prima
        </Link>
        <Suspense
          fallback={
            <div
              aria-hidden
              className="h-96 animate-pulse rounded-2xl bg-crema-300/60"
            />
          }
        >
          <Detalle params={params} />
        </Suspense>
      </section>
    </Escena>
  );
}
