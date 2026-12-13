"use client";

import { type ReactNode, useId, useRef } from "react";
import { colocarJunto } from "./colocar-junto";

export type ElementoFlotante = {
  clave: string | number;
  nombre: string;
  detalle?: string;
};

/**
 * «y 25 más»: un botón que abre, junto a él, una lista flotante con todo.
 * Usa la capa superior del navegador (popover): se cierra al tocar fuera
 * o con Esc, y no la tapa ningún contenedor.
 */
export function ListaFlotante({
  titulo,
  elementos,
  children,
}: {
  titulo: string;
  elementos: ElementoFlotante[];
  /** Texto del botón. */
  children: ReactNode;
}) {
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const colocar = () => colocarJunto(boton.current, panel.current);

  return (
    <>
      <button
        ref={boton}
        type="button"
        popoverTarget={id}
        onClick={colocar}
        className="font-semibold text-fucsia-700 underline-offset-4 select-none hover:underline"
      >
        {children}
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={titulo}
        className="selector-panel m-0 rounded-2xl border border-chocolate/10 bg-papel p-0 text-chocolate shadow-[0_18px_40px_-16px_rgb(61_28_12/0.45)]"
        style={{ position: "fixed", inset: "auto" }}
        onToggle={(e) => {
          // Ya abierto mide su alto real: ahí se decide arriba o abajo.
          if (e.newState === "open") colocar();
        }}
      >
        <p className="sticky top-0 border-b border-chocolate/10 bg-papel px-4 py-2.5 text-sm font-semibold">
          {titulo}
        </p>
        <ul className="divide-y divide-chocolate/10 text-sm">
          {elementos.map((e) => (
            <li key={e.clave} className="flex items-baseline gap-2 px-4 py-2">
              <span className="min-w-0 flex-1">{e.nombre}</span>
              {e.detalle && (
                <span className="shrink-0 text-chocolate-600 tabular-nums">
                  {e.detalle}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
