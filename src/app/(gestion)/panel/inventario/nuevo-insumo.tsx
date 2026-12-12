"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { crearInsumoAccion } from "./acciones";
import { FormularioNuevo } from "./formularios-insumo";
import { subseccionDe } from "./menu-bodega";
import { crearProductoAccion } from "./producto/acciones";
import type { InsumoOpcion } from "./producto/formulario-producto";
import { FormularioProductoNuevo } from "./producto/formulario-producto-nuevo";

type Clase = "producto" | "insumo";

/**
 * Botón para agregar a Bodega: en Productos abre «Nuevo producto» (lo que
 * se vende o una parte de «Armar helado») y en Inventario «Nuevo insumo»
 * (materia prima). Ventana flotante como en Promociones.
 */
export function NuevoInsumo({
  categorias,
  insumos,
}: {
  categorias: { id: number; nombre: string }[];
  insumos: InsumoOpcion[];
}) {
  const ruta = usePathname();
  const deLaPestana: Clase =
    subseccionDe(ruta) === "/panel/inventario/materia-prima"
      ? "insumo"
      : "producto";
  const [abierto, setAbierto] = useState<Clase | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(deLaPestana)}
        className="rounded-full bg-fucsia-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-fucsia"
      >
        {deLaPestana === "insumo" ? "+ Nuevo insumo" : "+ Nuevo producto"}
      </button>
      {abierto && (
        <Dialogo
          inicial={abierto}
          categorias={categorias}
          insumos={insumos}
          alCerrar={() => setAbierto(null)}
        />
      )}
    </>
  );
}

function Dialogo({
  inicial,
  categorias,
  insumos,
  alCerrar,
}: {
  inicial: Clase;
  categorias: { id: number; nombre: string }[];
  insumos: InsumoOpcion[];
  alCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const clase = inicial;
  useEffect(() => {
    const d = dialogo.current;
    d?.showModal();
    // Al crear se navega a la ficha y Next guarda oculta esta pantalla:
    // un diálogo modal que quedara abierto bloquearía todo lo demás.
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={dialogo}
      // El aviso de cierre llega después: si el diálogo ya se volvió a
      // abrir (React repite el efecto en desarrollo), se ignora.
      onClose={() => {
        if (!dialogo.current?.open) alCerrar();
      }}
      aria-labelledby="titulo-nuevo-inventario"
      className="m-auto max-h-[100dvh] w-full max-w-2xl overflow-y-auto rounded-none bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.25s_var(--ease-suave)] sm:max-h-[92dvh] sm:rounded-3xl"
    >
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="titulo-nuevo-inventario" className="text-2xl">
            {clase === "producto" ? "Nuevo producto" : "Nuevo insumo"}
          </h2>
          <button
            type="button"
            onClick={alCerrar}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Cancelar
          </button>
        </div>
        <p className="-mt-2 text-sm text-chocolate-600">
          {clase === "producto"
            ? "Lo que se vende suelto o una parte de «Armar helado»: para eso elige la categoría Sabores, Conos y vasos o Toppings."
            : "Lo que se compra y se guarda en bodega: helado, fruta, leche, empaques."}
        </p>
        <div>
          {clase === "producto" ? (
            <FormularioProductoNuevo
              accion={crearProductoAccion}
              categorias={categorias}
              insumos={insumos}
            />
          ) : (
            <FormularioNuevo accion={crearInsumoAccion} />
          )}
        </div>
      </div>
    </dialog>
  );
}
