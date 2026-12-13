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
import { estadoStock, Nivel } from "../../nivel";
import { Retrato, type Tono } from "../../retrato";
import { CasillaSeleccion } from "../../seleccion";
import { BuscarEnOtra, type OtraSeccion } from "../buscar-en-otra";
import { FiltroEstado } from "../filtro-estado";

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

/** Estado de un insumo para el filtro y la insignia de su tarjeta. */
type EstadoInsumo = "reponer" | "pronto" | "bien" | "lleno" | "inactivo";
function estadoDe(i: InsumoTarjeta): EstadoInsumo {
  if (!i.activo) return "inactivo";
  if (i.bajoMinimo) return "reponer";
  if (estadoStock(i.stockActual, i.stockMinimo) === "atento") return "pronto";
  if (i.capacidad && i.stockActual >= i.capacidad * 0.95) return "lleno";
  return "bien";
}

const chip =
  "h-10 shrink-0 rounded-full border border-chocolate/15 px-4 text-sm font-semibold transition-colors hover:border-chocolate/40 aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema";

function Tarjeta({ i, n }: { i: InsumoTarjeta; n: number }) {
  return (
    <li
      style={paso(n + 1)}
      className="entrada relative [contain-intrinsic-size:auto_16rem] [content-visibility:auto]"
    >
      <CasillaSeleccion clave={`i:${i.id}`} nombre={i.nombre} />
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
          {estadoDe(i) === "reponer" && (
            <span className="absolute top-2 left-2 rounded-full bg-fucsia-700 px-3 py-1 text-xs font-semibold text-white">
              Reponer
            </span>
          )}
          {estadoDe(i) === "pronto" && (
            <span className="absolute top-2 left-2 rounded-full bg-amarillo px-3 py-1 text-xs font-semibold text-chocolate">
              Reponer pronto
            </span>
          )}
          {estadoDe(i) === "lleno" && (
            <span className="absolute top-2 left-2 rounded-full bg-papel/90 px-3 py-1 text-xs font-semibold text-verde">
              Lleno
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
  otras,
  busquedaInicial = "",
}: {
  insumos: InsumoTarjeta[];
  /** Las otras pestañas, para sugerir buscar allá si aquí no hay nada. */
  otras: OtraSeccion[];
  busquedaInicial?: string;
}) {
  const [busqueda, setBusqueda] = useState(busquedaInicial);
  const [estado, setEstado] = useState<EstadoInsumo | null>(null);
  const [tipo, setTipo] = useState<TipoInsumo | null>(null);
  const texto = useDeferredValue(busqueda);
  const completa = useListaCompleta();

  const visibles = insumos.filter(
    (i) =>
      (estado === null || estadoDe(i) === estado) &&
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
  const delTipo = insumos.filter(
    (i) =>
      (tipo === null || i.tipo === tipo) &&
      coincideBusqueda(`${i.nombre} ${NOMBRE_TIPO[i.tipo]}`, texto),
  );
  const cuenta = (e: EstadoInsumo) =>
    delTipo.filter((i) => estadoDe(i) === e).length;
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
      </div>

      {sinCoincidencias && <BuscarEnOtra texto={texto} secciones={otras} />}

      <FiltroEstado
        actual={estado}
        alCambiar={setEstado}
        total={delTipo.length}
        opciones={[
          {
            valor: "reponer",
            texto: "Reponer",
            cuenta: cuenta("reponer"),
            punto: "bg-fucsia-700",
          },
          {
            valor: "pronto",
            texto: "Reponer pronto",
            cuenta: cuenta("pronto"),
            punto: "bg-amarillo",
          },
          {
            valor: "bien",
            texto: "Bien",
            cuenta: cuenta("bien"),
            punto: "bg-verde",
          },
          {
            valor: "lleno",
            texto: "Lleno",
            cuenta: cuenta("lleno"),
            punto: "bg-celeste",
          },
          {
            valor: "inactivo",
            texto: "Inactivo",
            cuenta: cuenta("inactivo"),
            punto: "bg-chocolate/30",
          },
        ]}
      />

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
          {estado
            ? "No hay insumos en ese estado con este filtro."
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
