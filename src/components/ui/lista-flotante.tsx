"use client";

import { type ReactNode, useId, useRef } from "react";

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

  // Al abrir: debajo del botón (o encima si no cabe), dentro de la pantalla.
  function colocar() {
    const b = boton.current?.getBoundingClientRect();
    const p = panel.current;
    if (!b || !p) return;
    const margen = 12;
    const ancho = Math.min(320, window.innerWidth - margen * 2);
    p.style.width = `${ancho}px`;
    const izquierda = Math.min(
      Math.max(margen, b.left),
      window.innerWidth - ancho - margen,
    );
    const abajo = window.innerHeight - b.bottom - margen;
    const arriba = b.top - margen;
    const haciaArriba = abajo < 240 && arriba > abajo;
    p.style.left = `${izquierda}px`;
    p.style.maxHeight = `${Math.min(420, haciaArriba ? arriba : abajo) - 6}px`;
    if (haciaArriba) {
      p.style.top = "auto";
      p.style.bottom = `${window.innerHeight - b.top + 6}px`;
    } else {
      p.style.bottom = "auto";
      p.style.top = `${b.bottom + 6}px`;
    }
  }

  return (
    <>
      <button
        ref={boton}
        type="button"
        popoverTarget={id}
        onClick={colocar}
        className="font-semibold text-fucsia-700 underline-offset-4 hover:underline"
      >
        {children}
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={titulo}
        className="selector-panel m-0 overflow-y-auto rounded-2xl border border-chocolate/10 bg-papel p-0 text-chocolate shadow-[0_18px_40px_-16px_rgb(61_28_12/0.45)]"
        style={{ position: "fixed", inset: "auto" }}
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
