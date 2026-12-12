"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { paso } from "@/components/movimiento/paso";
import { PRIMERAS, useListaCompleta } from "@/components/movimiento/progresivo";
import { AVANZAR } from "@/components/movimiento/tipos";
import { claseCampo } from "@/components/ui/formulario";
import type { EstadoDisponibilidad } from "@/datos/disponibilidad";
import { formatearDolares } from "@/lib/dinero";
import { coincideBusqueda } from "@/lib/texto";
import { Retrato } from "../retrato";
import { type Buscable, BuscarEnOtra } from "./buscar-en-otra";

export type ProductoDisponible = {
  id: number;
  nombre: string;
  precioCentavos: number;
  imagenUrl: string | null;
  categoriaId: number;
  categoria: string;
  porciones: number;
  limitante: string | null;
  estado: EstadoDisponibilidad;
  activo: boolean;
};

const ETIQUETA: Record<EstadoDisponibilidad, string> = {
  agotado: "Agotados",
  pocas: "Quedan pocas",
  disponible: "Disponibles",
};

function Insignia({ p }: { p: ProductoDisponible }) {
  if (!p.activo) {
    return (
      <span className="rounded-full bg-papel/90 px-3 py-1 text-xs font-semibold text-chocolate-600">
        No está a la venta
      </span>
    );
  }
  if (p.estado === "agotado") {
    return (
      <span className="rounded-full bg-chocolate px-3 py-1 text-xs font-semibold text-crema">
        Agotado
      </span>
    );
  }
  if (p.estado === "pocas") {
    return (
      <span className="rounded-full bg-amarillo px-3 py-1 text-xs font-semibold text-chocolate">
        {p.porciones === 1 ? "Queda 1" : `Quedan ${p.porciones}`}
      </span>
    );
  }
  return (
    <span className="rounded-full bg-papel px-3 py-1 text-xs font-semibold text-verde">
      {p.porciones > 99 ? "+99" : p.porciones} porciones
    </span>
  );
}

const chip =
  "h-10 shrink-0 rounded-full border border-chocolate/15 px-4 text-sm font-semibold transition-colors hover:border-chocolate/40 aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema";

export function ProductosDisponibles({
  productos,
  insumos = null,
  busquedaInicial = "",
}: {
  productos: ProductoDisponible[];
  /** Solo administración: la materia prima, para sugerir buscar allá. */
  insumos?: Buscable[] | null;
  busquedaInicial?: string;
}) {
  const [categoria, setCategoria] = useState<number | null>(null);
  const [estado, setEstado] = useState<EstadoDisponibilidad | null>(null);
  const [busqueda, setBusqueda] = useState(busquedaInicial);
  const completa = useListaCompleta();
  const texto = useDeferredValue(busqueda);

  const categorias = [
    ...new Map(productos.map((p) => [p.categoriaId, p.categoria])),
  ];
  const enCategoria = productos.filter(
    (p) =>
      (categoria === null || p.categoriaId === categoria) &&
      coincideBusqueda(`${p.nombre} ${p.categoria}`, texto),
  );
  const cuenta = (e: EstadoDisponibilidad) =>
    enCategoria.filter((p) => p.activo && p.estado === e).length;
  const sinCoincidencias =
    texto.trim() !== "" &&
    !productos.some((p) =>
      coincideBusqueda(`${p.nombre} ${p.categoria}`, texto),
    );
  const visibles = enCategoria.filter(
    (p) => estado === null || (p.activo && p.estado === estado),
  );

  return (
    <div className="space-y-5">
      <input
        type="search"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar producto…"
        aria-label="Buscar producto"
        className={`${claseCampo} sm:max-w-sm`}
      />
      {sinCoincidencias && (
        <BuscarEnOtra
          texto={texto}
          otros={insumos}
          seccion="Materia prima"
          href="/panel/inventario/materia-prima"
          haciaAdelante
        />
      )}
      {/* Resumen que también filtra: lo primero que se mira al empezar el turno. */}
      <div className="grid grid-cols-3 gap-2 sm:max-w-xl">
        {(["disponible", "pocas", "agotado"] as const).map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={estado === e}
            onClick={() => setEstado(estado === e ? null : e)}
            className="rounded-2xl border border-chocolate/10 bg-papel px-3 py-3 text-left transition-colors hover:border-chocolate/30 aria-pressed:border-chocolate aria-pressed:ring-1 aria-pressed:ring-chocolate"
          >
            <span className="block font-titulo text-3xl tabular-nums">
              {cuenta(e)}
            </span>
            <span className="block text-xs font-semibold text-chocolate-600 sm:text-sm">
              {ETIQUETA[e]}
            </span>
          </button>
        ))}
      </div>

      <div className="-mx-4 flex gap-2 sin-barra overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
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

      {visibles.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-chocolate/20 px-5 py-10 text-center text-chocolate-600">
          No hay productos con esa búsqueda o filtro.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {(completa ? visibles : visibles.slice(0, PRIMERAS)).map((p, n) => (
            <li
              key={p.id}
              style={paso(n + 1)}
              className="entrada [contain-intrinsic-size:auto_18rem] [content-visibility:auto]"
            >
              <Link
                href={`/panel/inventario/producto/${p.id}`}
                transitionTypes={AVANZAR}
                className="tarjeta-viva group block h-full overflow-hidden rounded-2xl border border-chocolate/10 bg-papel transition-colors hover:border-chocolate/30"
              >
                <div className="relative">
                  <Retrato
                    nombre={p.nombre}
                    imagenUrl={p.imagenUrl}
                    tono="fucsia"
                    apagado={p.estado === "agotado" || !p.activo}
                  />
                  <span className="absolute top-2 left-2">
                    <Insignia p={p} />
                  </span>
                </div>
                <div className="space-y-0.5 p-3 sm:p-4">
                  <p className="font-semibold leading-snug">{p.nombre}</p>
                  <p className="text-sm text-chocolate-600">
                    {formatearDolares(p.precioCentavos)} · {p.categoria}
                  </p>
                  {p.estado !== "disponible" && p.limitante && (
                    <p className="pt-1 text-sm text-fucsia-700">
                      {p.estado === "agotado" ? "Se acabó" : "Se acaba"}:{" "}
                      {p.limitante.toLowerCase()}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
