"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { paso } from "@/components/movimiento/paso";
import { PRIMERAS, useListaCompleta } from "@/components/movimiento/progresivo";
import { AVANZAR } from "@/components/movimiento/tipos";
import { claseCampo } from "@/components/ui/formulario";
import { TIPOS_INSUMO, type TipoInsumo, type Unidad } from "@/db/esquema";
import { formatearCantidad, NOMBRE_TIPO } from "@/lib/cantidades";
import { coincideBusqueda } from "@/lib/texto";
import { Nivel } from "../../nivel";
import { Retrato, type Tono } from "../../retrato";
import { type Buscable, BuscarEnOtra } from "../buscar-en-otra";

export type InsumoTarjeta = {
  id: number;
  nombre: string;
  unidad: Unidad;
  tipo: TipoInsumo;
  stockActual: number;
  stockMinimo: number;
  capacidad: number | null;
  imagenUrl: string | null;
  activo: boolean;
  bajoMinimo: boolean;
  productosQueLoUsan: number;
};

const TONO_TIPO: Record<TipoInsumo, Tono> = {
  helado: "fucsia",
  fruta: "amarillo",
  lacteo: "celeste",
  topping: "chocolate",
  cafeteria: "chocolate",
  cocina: "crema",
  preparado: "verde",
  empaque: "crema",
  otro: "crema",
};

const chip =
  "h-10 shrink-0 rounded-full border border-chocolate/15 px-4 text-sm font-semibold transition-colors hover:border-chocolate/40 aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema";

function Tarjeta({ i, n }: { i: InsumoTarjeta; n: number }) {
  return (
    <li
      style={paso(n + 1)}
      className="entrada [contain-intrinsic-size:auto_16rem] [content-visibility:auto]"
    >
      <Link
        href={`/panel/inventario/${i.id}`}
        transitionTypes={AVANZAR}
        className={`tarjeta-viva group block h-full overflow-hidden rounded-2xl border bg-papel transition-colors hover:border-chocolate/30 ${
          i.bajoMinimo ? "border-fucsia-700/40" : "border-chocolate/10"
        }`}
      >
        <div className="relative">
          <Retrato
            nombre={i.nombre}
            imagenUrl={i.imagenUrl}
            bajo
            tono={TONO_TIPO[i.tipo]}
            // Los recortes de la marca (sitio/) van enteros; las fotos llenan.
            ajuste={i.imagenUrl?.includes("/sitio/") ? "contener" : "cubrir"}
            apagado={!i.activo}
          />
          {i.bajoMinimo && (
            <span className="absolute top-2 left-2 rounded-full bg-fucsia-700 px-3 py-1 text-xs font-semibold text-white">
              Reponer
            </span>
          )}
        </div>
        <div className="space-y-2 p-3 sm:p-4">
          <p
            className={`font-semibold leading-snug ${i.activo ? "" : "text-chocolate-600 line-through"}`}
          >
            {i.nombre}
          </p>
          <p className="tabular-nums">
            <span className="font-titulo text-2xl">
              {formatearCantidad(i.stockActual, i.unidad)}
            </span>
            {i.capacidad && (
              <span className="text-sm text-chocolate-600">
                {" "}
                de {formatearCantidad(i.capacidad, i.unidad)}
              </span>
            )}
          </p>
          <Nivel
            actual={i.stockActual}
            minimo={i.stockMinimo}
            capacidad={i.capacidad}
          />
          <p className="text-xs text-chocolate-600">
            Mínimo {formatearCantidad(i.stockMinimo, i.unidad)} ·{" "}
            {i.productosQueLoUsan === 1
              ? "1 producto"
              : `${i.productosQueLoUsan} productos`}
          </p>
        </div>
      </Link>
    </li>
  );
}

function ordenPorTipo<T extends { tipo: TipoInsumo }>(lista: T[]) {
  return [...lista].sort(
    (a, b) => TIPOS_INSUMO.indexOf(a.tipo) - TIPOS_INSUMO.indexOf(b.tipo),
  );
}

export function TarjetasInsumos({
  insumos,
  productos,
  busquedaInicial = "",
}: {
  insumos: InsumoTarjeta[];
  /** Los productos, para sugerir buscar allá si aquí no hay nada. */
  productos: Buscable[];
  busquedaInicial?: string;
}) {
  const [busqueda, setBusqueda] = useState(busquedaInicial);
  const [soloBajos, setSoloBajos] = useState(false);
  const [tipo, setTipo] = useState<TipoInsumo | null>(null);
  const texto = useDeferredValue(busqueda);
  const completa = useListaCompleta();

  const visibles = insumos.filter(
    (i) =>
      (!soloBajos || i.bajoMinimo) &&
      (tipo === null || i.tipo === tipo) &&
      coincideBusqueda(`${i.nombre} ${NOMBRE_TIPO[i.tipo]}`, texto),
  );
  const sinCoincidencias =
    texto.trim() !== "" &&
    !insumos.some((i) =>
      coincideBusqueda(`${i.nombre} ${NOMBRE_TIPO[i.tipo]}`, texto),
    );
  // Primero los primeros grupos; el resto se dibuja justo después.
  const dibujar = completa
    ? visibles
    : ordenPorTipo(visibles).slice(0, PRIMERAS);
  const bajos = insumos.filter((i) => i.bajoMinimo).length;
  const tiposPresentes = TIPOS_INSUMO.filter((t) =>
    insumos.some((i) => i.tipo === t),
  );
  const grupos = tiposPresentes
    .map((t) => ({ tipo: t, insumos: dibujar.filter((i) => i.tipo === t) }))
    .filter((g) => g.insumos.length > 0);
  let n = 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar en bodega…"
          aria-label="Buscar insumo"
          className={`${claseCampo} sm:max-w-xs`}
        />
        <button
          type="button"
          aria-pressed={soloBajos}
          onClick={() => setSoloBajos((v) => !v)}
          className="h-12 rounded-full border border-chocolate/20 px-5 text-sm font-semibold transition-colors hover:border-fucsia-700 aria-pressed:border-fucsia-700 aria-pressed:bg-fucsia-50 aria-pressed:text-fucsia-700"
        >
          Bajo el mínimo · {bajos}
        </button>
      </div>

      {sinCoincidencias && (
        <BuscarEnOtra
          texto={texto}
          otros={productos}
          seccion="Productos"
          href="/panel/inventario"
          haciaAdelante={false}
        />
      )}

      <div className="-mx-4 flex gap-2 sin-barra overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        <button
          type="button"
          aria-pressed={tipo === null}
          onClick={() => setTipo(null)}
          className={chip}
        >
          Todo
        </button>
        {tiposPresentes.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tipo === t}
            onClick={() => setTipo(t)}
            className={chip}
          >
            {NOMBRE_TIPO[t]}
          </button>
        ))}
      </div>

      {grupos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-chocolate/20 px-5 py-10 text-center text-chocolate-600">
          {soloBajos
            ? "Nada está bajo el mínimo en este filtro."
            : "No hay insumos con ese nombre."}
        </p>
      ) : (
        grupos.map((g) => (
          <section
            key={g.tipo}
            aria-labelledby={`tipo-${g.tipo}`}
            className="space-y-3"
          >
            <h2
              id={`tipo-${g.tipo}`}
              className="flex items-baseline gap-2 text-2xl"
            >
              {NOMBRE_TIPO[g.tipo]}
              <span className="font-sans text-sm text-chocolate-600">
                {g.insumos.length}
              </span>
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
              {g.insumos.map((i) => (
                <Tarjeta key={i.id} i={i} n={n++} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
