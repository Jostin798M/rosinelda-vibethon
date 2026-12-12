"use client";

import { type ReactNode, useId, useRef } from "react";
import { colocarJunto } from "./colocar-junto";

/**
 * El «?» que explica algo con más detalle. Se abre al tocarlo (también
 * con teclado) y se cierra al tocar fuera o con Esc.
 */
export function BurbujaAyuda({
  titulo,
  children,
}: {
  /** Qué explica (para lectores de pantalla y como título). */
  titulo: string;
  children: ReactNode;
}) {
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        ref={boton}
        type="button"
        popoverTarget={id}
        onClick={(e) => {
          // Dentro de una etiqueta no debe elegir la opción.
          e.stopPropagation();
          colocarJunto(boton.current, panel.current, { ancho: 300 });
        }}
        aria-label={`Qué es: ${titulo}`}
        className="inline-grid size-5 shrink-0 font-sans place-items-center rounded-full border border-chocolate/30 align-middle text-xs font-semibold text-chocolate-600 transition-colors hover:border-chocolate hover:text-chocolate"
      >
        ?
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={titulo}
        className="selector-panel m-0 overflow-y-auto rounded-2xl bg-cacao p-4 text-left font-sans text-sm font-normal text-leche shadow-[0_18px_40px_-16px_rgb(61_28_12/0.6)]"
        style={{ position: "fixed", inset: "auto" }}
      >
        <p className="mb-1 font-semibold">{titulo}</p>
        <div className="space-y-1.5 text-leche/85">{children}</div>
      </div>
    </>
  );
}
