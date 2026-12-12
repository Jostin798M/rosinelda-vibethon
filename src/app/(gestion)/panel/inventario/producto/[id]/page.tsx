import Link from "next/link";
import { notFound } from "next/navigation";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { listarCategorias } from "@/datos/catalogo";
import { detalleDeProducto } from "@/datos/disponibilidad";
import { costosPorUnidad, listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { formatearCantidad } from "@/lib/cantidades";
import { formatearDolares } from "@/lib/dinero";
import { PARTES_DE_HELADO } from "@/lib/partes-helado";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { Retrato } from "../../retrato";
import { guardarProductoAccion } from "../acciones";
import { FormularioProducto } from "../formulario-producto";

export const metadata = { title: "Producto" };

const ESTADO = {
  agotado: { texto: "Agotado", clase: "bg-chocolate text-crema" },
  pocas: { texto: "Quedan pocas", clase: "bg-amarillo text-chocolate" },
  disponible: { texto: "Disponible", clase: "bg-verde/10 text-verde" },
};

/**
 * Ficha de un producto. Todos ven cuántas porciones hay y qué ingrediente
 * se acaba primero; administración ve además las cantidades de bodega y
 * puede editar el producto. Caja no ve gramos ni mililitros (ver D17).
 */
export default async function PaginaProducto({
  params,
}: PageProps<"/panel/inventario/producto/[id]">) {
  const { user } = await exigirPermiso("inventario:consultar");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const editable = puede(user.role, "catalogo:editar");
  const veBodega = puede(user.role, "insumos:consultar");

  const [p, categorias, insumos, costos] = await Promise.all([
    detalleDeProducto(db, id),
    editable ? listarCategorias(db) : null,
    editable ? listarInsumos(db) : null,
    editable ? costosPorUnidad(db) : null,
  ]);
  if (!p) notFound();
  const esParte = PARTES_DE_HELADO.includes(p.categoriaSlug);
  const mayor = Math.max(1, ...p.receta.map((l) => l.alcanza));

  return (
    <Escena>
      <section className="max-w-6xl">
        <Link
          href={
            esParte ? "/panel/inventario/armar-helado" : "/panel/inventario"
          }
          transitionTypes={VOLVER}
          className="entrada mb-6 inline-block text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline"
        >
          <Flecha direccion="izquierda" className="mr-1" />
          {esParte ? "Armar helado" : "Productos"}
        </Link>
        <div
          className={`grid grid-cols-[minmax(0,1fr)] gap-8 ${editable ? "lg:grid-cols-[minmax(0,1fr)_26rem]" : ""}`}
        >
          <div className="min-w-0 space-y-8">
            <header className="entrada grid gap-5 sm:grid-cols-[14rem_1fr] sm:items-end">
              <div className="overflow-hidden rounded-2xl">
                <Retrato
                  nombre={p.nombre}
                  imagenUrl={p.imagenUrl}
                  tono="fucsia"
                  apagado={p.estado === "agotado"}
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-chocolate-600">
                  {p.categoria} · {formatearDolares(p.precioCentavos)}
                  {!p.activo && " · No está a la venta"}
                </p>
                <h1 className="text-4xl">{p.nombre}</h1>
                <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-2">
                  <span className="font-titulo text-5xl tabular-nums">
                    {p.porciones}
                  </span>
                  <span className="text-lg text-chocolate-600">
                    {p.porciones === 1
                      ? "porción disponible"
                      : "porciones disponibles"}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${ESTADO[p.estado].clase}`}
                  >
                    {ESTADO[p.estado].texto}
                  </span>
                </p>
                {p.limitante && p.estado !== "disponible" && (
                  <p className="mt-2 text-fucsia-700">
                    {p.estado === "agotado" ? "Se acabó" : "Se acaba primero"}:{" "}
                    {p.limitante.toLowerCase()}
                  </p>
                )}
              </div>
            </header>

            {p.descripcion && (
              <p className="entrada max-w-prose text-chocolate-600 [--paso:1]">
                {p.descripcion}
              </p>
            )}

            <section
              aria-labelledby="titulo-receta"
              className="entrada space-y-3 [--paso:2]"
            >
              <h2 id="titulo-receta" className="text-2xl">
                Qué lleva
              </h2>
              <p className="text-sm text-chocolate-600">
                Para cuántas porciones alcanza cada ingrediente. Manda el que
                alcanza para menos.
              </p>
              <ul className="divide-y divide-chocolate/10 rounded-2xl border border-chocolate/10 bg-papel">
                {p.receta.map((l, n) => {
                  const limita = l.nombre === p.limitante;
                  return (
                    <li
                      key={l.insumoId}
                      style={paso(n + 3)}
                      className="entrada space-y-2 px-5 py-4"
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-semibold">
                          {veBodega ? (
                            <Link
                              href={`/panel/inventario/${l.insumoId}`}
                              transitionTypes={AVANZAR}
                              className="underline-offset-4 hover:text-fucsia-700 hover:underline"
                            >
                              {l.nombre}
                            </Link>
                          ) : (
                            l.nombre
                          )}
                          {l.basico && (
                            <span className="ml-2 rounded-full bg-chocolate px-2 py-0.5 align-middle text-xs font-semibold text-crema">
                              Básico
                            </span>
                          )}
                        </span>
                        <span
                          className={`text-sm tabular-nums ${limita ? "font-semibold text-fucsia-700" : "text-chocolate-600"}`}
                        >
                          alcanza para {l.alcanza}
                        </span>
                      </div>
                      <span
                        aria-hidden
                        className="block h-1.5 rounded-full bg-chocolate/10"
                      >
                        <span
                          className={`block h-full origin-left animate-[crecer_0.7s_var(--ease-suave)_both] rounded-full ${limita ? "bg-fucsia-700" : "bg-verde"}`}
                          style={{
                            width: `${Math.max((l.alcanza / mayor) * 100, l.alcanza > 0 ? 2 : 0)}%`,
                          }}
                        />
                      </span>
                      {veBodega && (
                        <p className="text-xs text-chocolate-600 tabular-nums">
                          {formatearCantidad(l.cantidad, l.unidad)} por porción
                          · hay {formatearCantidad(l.stock, l.unidad)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {editable && categorias && insumos && (
            <aside className="entrada min-w-0 [--paso:2]">
              <FormularioProducto
                accion={guardarProductoAccion.bind(null, id)}
                producto={{
                  ...p,
                  receta: p.receta.map((l) => ({
                    insumoId: l.insumoId,
                    cantidad: l.cantidad,
                    basico: l.basico,
                  })),
                }}
                categorias={categorias}
                insumos={insumos
                  .filter(
                    (i) =>
                      i.activo || p.receta.some((l) => l.insumoId === i.id),
                  )
                  .map((i) => ({ ...i, costo: costos?.get(i.id) ?? null }))}
              />
            </aside>
          )}
        </div>
      </section>
    </Escena>
  );
}
