"use client";

import { useRef } from "react";

/**
 * «Editar producto» o «Editar insumo» en una ventana flotante: la ficha
 * queda con lo que se consulta y el formulario largo no la estira.
 */
export function VentanaEditar({
  etiqueta,
  children,
}: {
  etiqueta: string;
  children: React.ReactNode;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full border-2 border-chocolate/20 bg-papel px-5 text-sm font-semibold transition-colors hover:border-chocolate"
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
          <path d="m13.5 3.5 3 3L7 16H4v-3Z" />
        </svg>
        {etiqueta}
      </button>
      <dialog
        ref={dialogo}
        aria-label={etiqueta}
        className="m-auto max-h-[100dvh] w-full max-w-2xl overflow-y-auto rounded-none bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.25s_var(--ease-suave)] sm:max-h-[92dvh] sm:rounded-3xl"
      >
        <div className="space-y-3 p-4 sm:p-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
            >
              Cerrar
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
