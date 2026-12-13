import Link from "next/link";
import { notFound } from "next/navigation";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import {
  historialDeInsumo,
  lotesDeInsumo,
  NOMBRE_MOTIVO,
  obtenerInsumo,
  productosQueUsan,
} from "@/datos/inventario";
import { db } from "@/db";
import type { TipoMovimiento } from "@/db/esquema";
import { formatearCantidad, NOMBRE_TIPO } from "@/lib/cantidades";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import {
  ajusteAccion,
  editarInsumoAccion,
  eliminarInsumoAccion,
  ingresoAccion,
  mermaAccion,
} from "../acciones";
import { Eliminar } from "../eliminar";
import { FormularioEdicion, TarjetaMovimiento } from "../formularios-insumo";
import { estadoStock, Nivel } from "../nivel";
import { Retrato } from "../retrato";
import { VentanaEditar } from "../ventana-editar";
import { Lotes } from "./lotes";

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
  const [insumo, movimientos, lotes, usan] = await Promise.all([
    obtenerInsumo(db, id),
    historialDeInsumo(db, id),
    lotesDeInsumo(db, id),
    productosQueUsan(db, id),
  ]);
  if (!insumo) notFound();
  const editable = puede(user.role, "inventario:editar");
  const estado = estadoStock(insumo.stockActual, insumo.stockMinimo);

  return (
    // En pantallas grandes, dos columnas independientes: a la izquierda la
    // ficha, lotes e historial; a la derecha mover stock. En tablet y
    // laptop (con el menú de Bodega al lado no cabrían) va todo en una
    // columna, con mover stock justo debajo de la ficha. Los datos del insumo se editan
    // en una ventana, así ninguna columna se estira de más.
    <div
      className={`grid grid-cols-[minmax(0,1fr)] items-start gap-6 ${editable ? "2xl:grid-cols-[minmax(0,1fr)_24rem]" : ""}`}
    >
      <div className="contents 2xl:block 2xl:space-y-6">
        <header className="entrada order-1 grid grid-cols-[6.5rem_1fr] items-center gap-4 rounded-3xl border border-chocolate/10 bg-papel p-4 sm:grid-cols-[11rem_1fr] sm:gap-5 sm:p-5 2xl:grid-cols-[16rem_1fr]">
          <div className="overflow-hidden rounded-2xl">
            <Retrato
              nombre={insumo.nombre}
              imagenUrl={insumo.imagenUrl}
              ajuste={
                insumo.imagenUrl?.includes("/sitio/") ? "contener" : "cubrir"
              }
              apagado={!insumo.activo}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-chocolate-600">
              {NOMBRE_TIPO[insumo.tipo]}
            </p>
            <h1 className="text-3xl sm:text-4xl">{insumo.nombre}</h1>
            <p className="mt-3 font-titulo text-3xl tabular-nums sm:text-5xl">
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
            {editable && (
              <div className="mt-4 flex flex-wrap gap-2">
                <VentanaEditar etiqueta="Editar insumo">
                  <FormularioEdicion
                    accion={editarInsumoAccion.bind(null, id)}
                    unidad={insumo.unidad}
                    valores={{
                      nombre: insumo.nombre,
                      tipo: insumo.tipo,
                      stockMinimo: insumo.stockMinimo,
                      capacidad: insumo.capacidad,
                      diasEntrega: insumo.diasEntrega,
                      vidaUtilDias: insumo.vidaUtilDias,
                      activo: insumo.activo,
                      imagenUrl: insumo.imagenUrl,
                    }}
                  />
                </VentanaEditar>
                <Eliminar
                  que="insumo"
                  nombre={insumo.nombre}
                  conHistorial={movimientos.length > 0}
                  accion={eliminarInsumoAccion.bind(null, id)}
                />
              </div>
            )}
            {usan.length > 0 && (
              <div className="mt-3">
                <p className="mb-1.5 text-xs font-semibold text-chocolate-600">
                  Se vende en Productos como
                </p>
                <ul className="flex flex-wrap gap-1.5">
                  {usan.slice(0, 6).map((u) => (
                    <li key={u.id}>
                      <Link
                        href={`/panel/inventario/producto/${u.id}`}
                        transitionTypes={AVANZAR}
                        className="inline-block rounded-full bg-crema-200 px-3 py-1 text-sm font-semibold transition-colors hover:bg-fucsia-50 hover:text-fucsia-700"
                      >
                        {u.nombre}
                      </Link>
                    </li>
                  ))}
                  {usan.length > 6 && (
                    <li className="px-2 py-1 text-sm text-chocolate-600">
                      y {usan.length - 6} más
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </header>

        <section className="entrada order-3 [--paso:2]">
          <h2 className="mb-1 text-2xl">En bodega por lote</h2>
          <p className="mb-3 text-sm text-chocolate-600">
            Se usa primero lo que vence antes.
          </p>
          <Lotes lotes={lotes} unidad={insumo.unidad} editable={editable} />
          <h2 className="mt-8 mb-3 flex items-baseline justify-between gap-3 text-2xl">
            Historial
            {movimientos.length > 0 && (
              <span className="font-sans text-sm font-normal text-chocolate-600">
                {movimientos.length === 1
                  ? "1 movimiento"
                  : `${movimientos.length} movimientos`}
              </span>
            )}
          </h2>
          {movimientos.length === 0 ? (
            <p className="text-chocolate-600">Todavía no hay movimientos.</p>
          ) : (
            // Altura fija con su propio scroll: no hay que bajar hasta el
            // fondo de la página para ver lo más viejo.
            <ol
              aria-label="Historial de movimientos"
              className="max-h-[26rem] divide-y divide-chocolate/10 overflow-y-auto overscroll-contain rounded-2xl border border-chocolate/10 bg-papel"
            >
              {movimientos.map((m) => (
                <li
                  key={m.id}
                  className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 px-5 py-3"
                >
                  <span className="font-semibold">
                    {m.tipo === "ajuste" && m.motivo
                      ? m.motivo === "conteo"
                        ? "Conteo físico"
                        : `Merma · ${NOMBRE_MOTIVO[m.motivo]}`
                      : TIPO[m.tipo]}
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
        <div className="contents 2xl:block 2xl:space-y-6">
          <div className="entrada order-2 [--paso:1]">
            <TarjetaMovimiento
              ingreso={ingresoAccion.bind(null, id)}
              merma={mermaAccion.bind(null, id)}
              ajuste={ajusteAccion.bind(null, id)}
              unidad={insumo.unidad}
              actual={insumo.stockActual}
              vidaUtilDias={insumo.vidaUtilDias}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaginaInsumo({
  params,
}: PageProps<"/panel/inventario/[id]">) {
  return (
    <Escena>
      <section>
        <Link
          href="/panel/inventario/materia-prima"
          transitionTypes={VOLVER}
          className="entrada mb-6 inline-block text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline"
        >
          <Flecha direccion="izquierda" className="mr-1" />
          Inventario
        </Link>
        <Detalle params={params} />
      </section>
    </Escena>
  );
}
