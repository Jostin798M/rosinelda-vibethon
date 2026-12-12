import Link from "next/link";
import { notFound } from "next/navigation";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { listarCategorias, productoTieneVentas } from "@/datos/catalogo";
import { detalleDeProducto } from "@/datos/disponibilidad";
import { costosPorUnidad, listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { formatearCantidad } from "@/lib/cantidades";
import { formatearDolares } from "@/lib/dinero";
import { PARTES_DE_HELADO } from "@/lib/partes-helado";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { Eliminar } from "../../eliminar";
import { Retrato } from "../../retrato";
import { VentanaEditar } from "../../ventana-editar";
import { eliminarProductoAccion, guardarProductoAccion } from "../acciones";
import { FormularioProducto } from "../formulario-producto";

export const metadata = { title: "Producto" };

const ESTADO = {
  agotado: { texto: "No disponible", clase: "bg-chocolate text-crema" },
  pocas: { texto: "Por agotarse", clase: "bg-amarillo text-chocolate" },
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

  const [p, categorias, insumos, costos, vendido] = await Promise.all([
    detalleDeProducto(db, id),
    editable ? listarCategorias(db) : null,
    editable ? listarInsumos(db) : null,
    editable ? costosPorUnidad(db) : null,
    editable ? productoTieneVentas(db, id) : false,
  ]);
  if (!p) notFound();
  const esParte = PARTES_DE_HELADO.includes(p.categoriaSlug);
  const mayor = Math.max(1, ...p.receta.map((l) => l.alcanza));
  // Si el producto es una sola materia prima servida (una bola, un
  // topping, un cono), «Bodega» lleva a esa materia prima para reponerla.
  const deBodega = veBodega && p.receta.length === 1 ? p.receta[0] : null;
  // El ingrediente que se acabó (o se acaba primero), para ir a reponerlo.
  const limitante = p.receta.find((l) => l.nombre === p.limitante) ?? null;
  const costo =
    costos && p.receta.every((l) => costos.get(l.insumoId) != null)
      ? Math.round(
          p.receta.reduce(
            (s, l) => s + l.cantidad * (costos.get(l.insumoId) ?? 0),
            0,
          ),
        )
      : null;

  const cifras = [
    {
      titulo:
        p.porciones === 1 ? "Porción disponible" : "Porciones disponibles",
      valor: String(p.porciones),
      nota: ESTADO[p.estado].texto,
      clase: ESTADO[p.estado].clase,
    },
    {
      titulo: "Precio",
      valor: formatearDolares(p.precioCentavos),
      nota: p.activo ? "A la venta" : "No está a la venta",
    },
    ...(costo !== null
      ? [
          {
            titulo: "Cuesta hacerlo",
            valor: formatearDolares(costo),
            nota: "Según lo pagado en bodega",
          },
          {
            titulo: "Queda por porción",
            valor: formatearDolares(p.precioCentavos - costo),
            nota:
              p.precioCentavos > 0
                ? `${Math.round(((p.precioCentavos - costo) / p.precioCentavos) * 100)} % del precio`
                : "",
          },
        ]
      : []),
  ];

  return (
    <Escena>
      <section className="space-y-6">
        <Link
          href="/panel/inventario"
          transitionTypes={VOLVER}
          className="entrada inline-block text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline"
        >
          <Flecha direccion="izquierda" className="mr-1" />
          Productos
        </Link>

        <header className="entrada grid grid-cols-[6.5rem_1fr] items-center gap-4 rounded-3xl border border-chocolate/10 bg-papel p-4 sm:grid-cols-[13rem_1fr] sm:gap-6 sm:p-5">
          <div className="overflow-hidden rounded-2xl">
            <Retrato
              nombre={p.nombre}
              imagenUrl={p.imagenUrl}
              tono="fucsia"
              apagado={p.estado === "agotado"}
            />
          </div>
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-crema-200 px-2.5 py-1">
                {p.categoria}
              </span>
              {esParte && (
                <span className="rounded-full bg-fucsia-50 px-2.5 py-1 text-fucsia-700">
                  Parte de «Armar helado»
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl">{p.nombre}</h1>
            {p.descripcion && (
              <p className="max-w-prose text-chocolate-600 max-sm:hidden">
                {p.descripcion}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {editable && categorias && insumos && (
                <VentanaEditar etiqueta="Editar producto">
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
                </VentanaEditar>
              )}
              {deBodega && (
                <Link
                  href={`/panel/inventario/${deBodega.insumoId}`}
                  transitionTypes={AVANZAR}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-chocolate px-5 text-sm font-semibold text-crema transition-transform active:scale-[0.98]"
                >
                  Bodega
                  <span className="font-normal opacity-80">
                    · {deBodega.nombre}, hay{" "}
                    {formatearCantidad(deBodega.stock, deBodega.unidad)}
                  </span>
                  <Flecha />
                </Link>
              )}
              {editable && (
                <Eliminar
                  que="producto"
                  nombre={p.nombre}
                  conHistorial={vendido}
                  accion={eliminarProductoAccion.bind(null, id)}
                />
              )}
            </div>
          </div>
        </header>

        <dl
          className={`entrada grid grid-cols-2 gap-3 [--paso:1] ${cifras.length > 2 ? "lg:grid-cols-4" : ""}`}
        >
          {cifras.map((c) => (
            <div
              key={c.titulo}
              className="rounded-2xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
            >
              <dt className="text-sm font-semibold">{c.titulo}</dt>
              <dd className="font-titulo text-3xl tabular-nums">{c.valor}</dd>
              {c.nota && (
                <dd className="mt-1 text-xs">
                  {"clase" in c && c.clase ? (
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${c.clase}`}
                    >
                      {c.nota}
                    </span>
                  ) : (
                    <span className="text-chocolate-600">{c.nota}</span>
                  )}
                </dd>
              )}
            </div>
          ))}
        </dl>

        {p.limitante && p.estado !== "disponible" && (
          <p className="entrada flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-fucsia-50 px-5 py-3 text-fucsia-700 [--paso:1]">
            <span>
              {p.estado === "agotado" ? "Se acabó" : "Se acaba primero"}:{" "}
              {limitante && veBodega ? (
                <Link
                  href={`/panel/inventario/${limitante.insumoId}`}
                  transitionTypes={AVANZAR}
                  className="font-semibold underline decoration-fucsia-700/40 underline-offset-2 hover:decoration-fucsia-700"
                >
                  {p.limitante.toLowerCase()}
                </Link>
              ) : (
                <span className="font-semibold">
                  {p.limitante.toLowerCase()}
                </span>
              )}
            </span>
            {limitante && veBodega && (
              <Link
                href={`/panel/inventario/${limitante.insumoId}`}
                transitionTypes={AVANZAR}
                className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
              >
                Reponer en bodega
                <Flecha />
              </Link>
            )}
          </p>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6">
          <section
            aria-labelledby="titulo-receta"
            className="entrada space-y-3 rounded-3xl border border-chocolate/10 bg-papel p-5 [--paso:2]"
          >
            <div>
              <h2 id="titulo-receta" className="text-2xl">
                Qué lleva
              </h2>
              <p className="text-sm text-chocolate-600">
                Para cuántas porciones alcanza cada ingrediente. Manda el que
                alcanza para menos.
              </p>
            </div>
            <ul className="divide-y divide-chocolate/10">
              {p.receta.map((l, n) => {
                const limita = l.nombre === p.limitante;
                return (
                  <li
                    key={l.insumoId}
                    style={paso(n + 3)}
                    className="entrada space-y-2 py-3"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-semibold">
                        {l.nombre}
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
                      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-chocolate-600 tabular-nums">
                        <span>
                          {formatearCantidad(l.cantidad, l.unidad)} por porción
                          · hay {formatearCantidad(l.stock, l.unidad)}
                        </span>
                        <Link
                          href={`/panel/inventario/${l.insumoId}`}
                          transitionTypes={AVANZAR}
                          className="font-semibold text-fucsia-700 underline-offset-4 hover:underline"
                        >
                          Ver en bodega
                        </Link>
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </section>
    </Escena>
  );
}
