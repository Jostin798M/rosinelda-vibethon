"use client";

import { useEffect, useRef, useState } from "react";
import { crearInsumoAccion } from "./acciones";
import { FormularioNuevo } from "./formularios-insumo";

/**
 * Botón «Nuevo insumo» que abre el formulario en una ventana flotante,
 * como en Promociones, sin salir del inventario. Al crearlo, la acción
 * lleva a la ficha del insumo nuevo.
 */
export function NuevoInsumo() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rounded-full bg-fucsia-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-fucsia"
      >
        + Nuevo insumo
      </button>
      {abierto && <Dialogo alCerrar={() => setAbierto(false)} />}
    </>
  );
}

function Dialogo({ alCerrar }: { alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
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
      aria-labelledby="titulo-nuevo-insumo"
      className="m-auto max-h-[100dvh] w-full max-w-2xl overflow-y-auto rounded-none bg-crema p-0 text-chocolate backdrop:bg-chocolate/60 open:animate-[aparecer_0.25s_var(--ease-suave)] sm:max-h-[92dvh] sm:rounded-3xl"
    >
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="titulo-nuevo-insumo" className="text-2xl">
            Nuevo insumo
          </h2>
          <button
            type="button"
            onClick={alCerrar}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Cancelar
          </button>
        </div>
        <FormularioNuevo accion={crearInsumoAccion} />
      </div>
    </dialog>
  );
}
