"use client";

import Image from "next/image";
import { useDeferredValue, useState } from "react";
import { PRIMERAS, useListaCompleta } from "@/components/movimiento/progresivo";
import { claseCampo } from "@/components/ui/formulario";
import type { EstadoDisponibilidad } from "@/datos/disponibilidad";
import { formatearDolares } from "@/lib/dinero";
import { coincideBusqueda } from "@/lib/texto";

export type ProductoCaja = {
  id: number;
  nombre: string;
  precioCentavos: number;
  imagenUrl: string | null;
  categoriaId: number;
  categoria: string;
  porciones: number;
  estado: EstadoDisponibilidad;
};

export type Linea = { productoId: number; cantidad: number; nota: string };

/** Estado del pedido que se arma en pantalla (venta rápida o ronda de mesa). */
export function usePedido() {
  const [lineas, setLineas] = useState<Linea[]>([]);
  // Funciones aparte que solo usan setLineas: React Compiler las deja
  // estables y las tarjetas del catálogo no se vuelven a dibujar todas.
  const agregar = (productoId: number) =>
    setLineas((ls) =>
      ls.some((l) => l.productoId === productoId)
        ? ls.map((l) =>
            l.productoId === productoId
              ? { ...l, cantidad: l.cantidad + 1 }
              : l,
          )
        : [...ls, { productoId, cantidad: 1, nota: "" }],
    );
  const cambiar = (productoId: number, cambio: Partial<Linea>) =>
    setLineas((ls) =>
      ls
        .map((l) => (l.productoId === productoId ? { ...l, ...cambio } : l))
        .filter((l) => l.cantidad > 0),
    );
  const vaciar = () => setLineas([]);
  return { lineas, agregar, cambiar, vaciar };
}

const chip =
  "h-10 shrink-0 rounded-full border border-chocolate/15 px-4 text-sm font-semibold transition-colors hover:border-chocolate/40 aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema";

/** Productos para tocar y agregar. Lo agotado se ve pero no se puede agregar. */
export function CatalogoCaja({
  productos,
  lineas,
  alAgregar,
}: {
  productos: ProductoCaja[];
  lineas: Linea[];
  alAgregar: (id: number) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<number | null>(null);
  const completo = useListaCompleta();
  const texto = useDeferredValue(busqueda);
  const categorias = [
    ...new Map(productos.map((p) => [p.categoriaId, p.categoria])),
  ];
  const enPedido = new Map(lineas.map((l) => [l.productoId, l.cantidad]));
  const visibles = productos.filter(
    (p) =>
      (categoria === null || p.categoriaId === categoria) &&
      coincideBusqueda(`${p.nombre} ${p.categoria}`, texto),
  );

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar producto…"
        aria-label="Buscar producto"
        className={claseCampo}
      />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        <button
          type="button"
          aria-pressed={categoria === null}
          onClick={() => setCategoria(null)}
          className={chip}
        >
          Todo
        </button>
        {categorias.map(([id, nombre]) => (
          <button
            key={id}
            type="button"
            aria-pressed={categoria === id}
            onClick={() => setCategoria(id)}
            className={chip}
          >
            {nombre}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
        {(completo ? visibles : visibles.slice(0, PRIMERAS)).map((p) => (
          <TarjetaCaja
            key={p.id}
            producto={p}
            enPedido={enPedido.get(p.id) ?? 0}
            alAgregar={alAgregar}
          />
        ))}
      </ul>
      {visibles.length === 0 && (
        <p className="rounded-2xl border border-dashed border-chocolate/20 px-5 py-10 text-center text-chocolate-600">
          No hay productos con esa búsqueda.
        </p>
      )}
    </div>
  );
}

/**
 * Una tarjeta del catálogo. Va aparte para que, al tocar un producto,
 * React vuelva a dibujar solo esa tarjeta y no las 60. Las que están
 * fuera de la pantalla no se pintan (content-visibility).
 */
function TarjetaCaja({
  producto: p,
  enPedido: n,
  alAgregar,
}: {
  producto: ProductoCaja;
  enPedido: number;
  alAgregar: (id: number) => void;
}) {
  const agotado = p.estado === "agotado" || n >= p.porciones;
  return (
    <li className="[contain-intrinsic-size:auto_15rem] [content-visibility:auto]">
      <button
        type="button"
        disabled={agotado}
        onClick={() => alAgregar(p.id)}
        aria-label={`Agregar ${p.nombre}`}
        className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-chocolate/10 bg-white text-left transition-[transform,border-color] active:scale-[0.97] enabled:hover:border-chocolate/30 disabled:cursor-not-allowed disabled:opacity-55"
      >
        <span className="relative block aspect-[3/2] bg-fucsia-50">
          {p.imagenUrl && (
            <Image
              src={p.imagenUrl}
              alt=""
              fill
              sizes="(min-width: 1280px) 14rem, (min-width: 640px) 30vw, 45vw"
              className={`object-cover ${p.estado === "agotado" ? "grayscale" : ""}`}
            />
          )}
          {n > 0 && (
            <span
              key={n}
              className="absolute top-2 right-2 grid size-8 animate-[aparecer_0.2s_var(--ease-suave)] place-items-center rounded-full bg-fucsia-700 text-sm font-bold text-white tabular-nums"
            >
              {n}
            </span>
          )}
          {p.estado !== "disponible" && (
            <span className="absolute bottom-2 left-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-chocolate">
              {p.estado === "agotado" ? "Agotado" : `Quedan ${p.porciones}`}
            </span>
          )}
        </span>
        <span className="flex flex-1 flex-col justify-between gap-1 p-3">
          <span className="text-sm font-semibold leading-snug">{p.nombre}</span>
          <span className="text-sm text-chocolate-600 tabular-nums">
            {formatearDolares(p.precioCentavos)}
          </span>
        </span>
      </button>
    </li>
  );
}

/** Lo que se va a cobrar o a enviar a la mesa, con cantidades y notas. */
export function ListaPedido({
  productos,
  lineas,
  alCambiar,
  conNotas = false,
}: {
  productos: ProductoCaja[];
  lineas: Linea[];
  alCambiar: (id: number, cambio: Partial<Linea>) => void;
  conNotas?: boolean;
}) {
  const porId = new Map(productos.map((p) => [p.id, p]));
  if (lineas.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-chocolate-600">
        Toca un producto para agregarlo.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-chocolate/10">
      {lineas.map((l) => {
        const p = porId.get(l.productoId);
        if (!p) return null;
        return (
          <li key={l.productoId} className="space-y-2 py-3">
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.nombre}</span>
                <span className="text-sm text-chocolate-600 tabular-nums">
                  {formatearDolares(p.precioCentavos * l.cantidad)}
                </span>
              </span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    alCambiar(l.productoId, { cantidad: l.cantidad - 1 })
                  }
                  aria-label={`Uno menos de ${p.nombre}`}
                  className="grid size-9 place-items-center rounded-full border border-chocolate/15 text-lg hover:border-chocolate"
                >
                  −
                </button>
                <span className="w-7 text-center font-semibold tabular-nums">
                  {l.cantidad}
                </span>
                <button
                  type="button"
                  disabled={l.cantidad >= p.porciones}
                  onClick={() =>
                    alCambiar(l.productoId, { cantidad: l.cantidad + 1 })
                  }
                  aria-label={`Uno más de ${p.nombre}`}
                  className="grid size-9 place-items-center rounded-full border border-chocolate/15 text-lg hover:border-chocolate disabled:opacity-40"
                >
                  +
                </button>
              </span>
            </div>
            {conNotas && (
              <input
                value={l.nota}
                onChange={(e) =>
                  alCambiar(l.productoId, { nota: e.target.value })
                }
                placeholder="Nota: sin crema, para llevar…"
                aria-label={`Nota para ${p.nombre}`}
                maxLength={120}
                className="h-9 w-full rounded-lg border border-chocolate/10 bg-crema-200/50 px-3 text-sm outline-none focus:border-fucsia-700"
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
