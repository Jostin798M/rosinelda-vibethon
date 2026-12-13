"use client";

import { useRef, useState } from "react";
import {
  NOMBRE_PERIODO_PANEL,
  PERIODOS_PANEL,
  type PeriodoPanel,
} from "@/lib/periodos";

const AYUDA: Record<PeriodoPanel, string> = {
  hoy: "Desde la apertura hasta ahora.",
  ayer: "El día completo de ayer.",
  semana: "Los últimos 7 días, con hoy.",
  mes: "Desde el día 1 de este mes.",
};

/**
 * «Descargar PDF»: primero pregunta de qué periodo, luego baja el informe
 * armado como documento (portada, gráficas y explicación de cada cifra).
 */
export function DescargarPdf({ actual }: { actual: PeriodoPanel }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [periodo, setPeriodo] = useState<PeriodoPanel>(actual);
  const [bajando, setBajando] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPeriodo(actual);
          dialogo.current?.showModal();
        }}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-chocolate px-6 font-semibold text-crema"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 2.5h6.5L15 6v11.5H5Z" />
          <path d="M10 8.5v6m0 0-2.5-2.5M10 14.5l2.5-2.5" />
        </svg>
        Descargar PDF
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby="titulo-pdf"
        className="m-auto w-[min(100%-2rem,30rem)] rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        <form
          method="dialog"
          className="space-y-5 p-6"
          onSubmit={() => {
            setBajando(true);
            // El navegador baja el archivo; el botón vuelve en unos segundos.
            setTimeout(() => setBajando(false), 6000);
            window.location.href = `/panel/informe/pdf?periodo=${periodo}`;
          }}
        >
          <div>
            <h2 id="titulo-pdf" className="text-2xl">
              ¿De qué periodo?
            </h2>
            <p className="mt-1 text-sm text-chocolate-600">
              El PDF trae las cifras, gráficas y una explicación de cada parte,
              incluida dónde se está perdiendo plata.
            </p>
          </div>
          <fieldset className="grid gap-2">
            <legend className="sr-only">Periodo</legend>
            {PERIODOS_PANEL.map((p) => (
              <label
                key={p}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-chocolate/10 px-4 py-3 has-[:checked]:border-fucsia-700 has-[:checked]:bg-fucsia-50"
              >
                <input
                  type="radio"
                  name="periodo"
                  value={p}
                  checked={periodo === p}
                  onChange={() => setPeriodo(p)}
                  className="size-5 accent-fucsia-700"
                />
                <span>
                  <span className="block font-semibold">
                    {NOMBRE_PERIODO_PANEL[p]}
                  </span>
                  <span className="block text-sm text-chocolate-600">
                    {AYUDA[p]}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="h-11 rounded-full px-5 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={bajando}
              className="h-11 rounded-full bg-fucsia-700 px-5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {bajando ? "Preparando…" : "Descargar PDF"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
