"use client";

import { useActionState, useRef } from "react";
import { Aviso } from "@/components/ui/formulario";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";

/**
 * «Eliminar» de un producto o un insumo: pregunta antes, explica qué
 * pasa con el historial y muestra por qué no se pudo (por ejemplo, un
 * insumo que todavía llevan algunas recetas).
 */
export function Eliminar({
  que,
  nombre,
  conHistorial,
  accion,
}: {
  /** «producto» o «insumo». */
  que: string;
  nombre: string;
  /** Ya tiene ventas o movimientos: se explica que el historial queda. */
  conHistorial: boolean;
  accion: (p: EstadoAccion, f: FormData) => Promise<EstadoAccion>;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [estado, enviar, enviando] = useActionState(accion, ESTADO_INICIAL);
  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full border-2 border-rojo/30 px-5 text-sm font-semibold text-rojo transition-colors hover:border-rojo"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3.5 5.5h13M8 5.5V4h4v1.5M5 5.5l.8 11h8.4l.8-11M8.5 9v5M11.5 9v5" />
        </svg>
        Eliminar
      </button>
      <dialog
        ref={dialogo}
        aria-label={`Eliminar ${nombre}`}
        className="m-auto w-[min(100%-2rem,28rem)] rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        <form action={enviar} className="space-y-4 p-6">
          <h2 className="text-2xl">¿Eliminar {nombre}?</h2>
          <p className="text-chocolate-600">
            {conHistorial
              ? `Deja de aparecer en la caja, en bodega y en las listas. Las facturas y el historial que ya lo nombran se quedan como están.`
              : `Se borra del todo. No tiene ventas ni movimientos, así que no se pierde ningún historial.`}
          </p>
          <p className="text-sm text-chocolate-600">
            No se puede deshacer: si lo necesitas otra vez, tendrás que crear el{" "}
            {que} de nuevo.
          </p>
          <Aviso estado={estado} />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="h-11 rounded-full px-5 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="h-11 rounded-full bg-rojo px-5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
            >
              {enviando ? "Eliminando…" : "Sí, eliminar"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
