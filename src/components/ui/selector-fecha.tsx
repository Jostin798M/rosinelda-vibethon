"use client";
/**
 * Selector de fecha propio, con la misma estética que <Selector>: un
 * botón que abre un calendario en la capa superior (Popover API). La
 * semana empieza el lunes. El valor es AAAA-MM-DD ("" = sin fecha).
 */
import { useId, useRef, useState } from "react";
import { colocarJunto } from "./colocar-junto";

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const DIAS = ["L", "M", "M", "J", "V", "S", "D"];

const aTexto = (a: number, m: number, d: number) =>
  `${a}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const hoyTexto = () => {
  const h = new Date();
  return aTexto(h.getFullYear(), h.getMonth(), h.getDate());
};
const partes = (v: string) => {
  const [a, m, d] = v.split("-").map(Number);
  return { a, m: m - 1, d };
};
const legible = (v: string) => {
  const { a, m, d } = partes(v);
  return `${d} ${MESES[m].slice(0, 3)} ${a}`;
};

export function SelectorFecha({
  valor,
  alCambiar,
  etiqueta,
  min,
  max,
  placeholder = "Cualquier día",
}: {
  valor: string;
  alCambiar: (valor: string) => void;
  etiqueta: string;
  min?: string;
  max?: string;
  placeholder?: string;
}) {
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const base = partes(valor || hoyTexto());
  const [vista, setVista] = useState({ a: base.a, m: base.m });
  const hoy = hoyTexto();

  const primero = new Date(vista.a, vista.m, 1);
  const vacios = (primero.getDay() + 6) % 7;
  const dias = new Date(vista.a, vista.m + 1, 0).getDate();
  const mover = (delta: number) =>
    setVista((v) => {
      const f = new Date(v.a, v.m + delta, 1);
      return { a: f.getFullYear(), m: f.getMonth() };
    });
  const elegir = (v: string) => {
    alCambiar(v);
    panel.current?.hidePopover();
    boton.current?.focus();
  };

  return (
    <>
      <button
        ref={boton}
        type="button"
        popoverTarget={`${id}-cal`}
        aria-label={`${etiqueta}: ${valor ? legible(valor) : placeholder}`}
        className="group flex h-12 w-full items-center gap-2 rounded-xl border border-chocolate/20 bg-papel px-4 text-left text-base outline-none transition-colors hover:border-chocolate/40 focus-visible:border-fucsia-700 focus-visible:ring-2 focus-visible:ring-fucsia/20"
      >
        <span
          className={`min-w-0 flex-1 truncate ${valor ? "" : "text-chocolate-600/70"}`}
        >
          {valor ? legible(valor) : placeholder}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 shrink-0 text-chocolate-600"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
        >
          <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" />
          <path d="M3 8.5h14M7 2.5v4M13 2.5v4" />
        </svg>
      </button>
      <div
        ref={panel}
        id={`${id}-cal`}
        popover="auto"
        role="dialog"
        aria-label={etiqueta}
        onBeforeToggle={(e) => {
          if ((e as unknown as ToggleEvent).newState !== "open") return;
          const b = partes(valor || hoy);
          setVista({ a: b.a, m: b.m });
          colocarJunto(boton.current, panel.current, { ancho: 300, alto: 380 });
        }}
        className="selector-panel m-0 rounded-2xl border border-chocolate/10 bg-papel p-3 text-chocolate shadow-[0_18px_40px_-16px_rgb(61_28_12/0.45)]"
        style={{ position: "fixed", inset: "auto" }}
      >
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => mover(-1)}
            aria-label="Mes anterior"
            className="grid size-9 place-items-center rounded-full hover:bg-crema"
          >
            ‹
          </button>
          <p className="font-titulo text-lg first-letter:uppercase">
            {MESES[vista.m]} {vista.a}
          </p>
          <button
            type="button"
            onClick={() => mover(1)}
            aria-label="Mes siguiente"
            className="grid size-9 place-items-center rounded-full hover:bg-crema"
          >
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {DIAS.map((d, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: letras repetidas
              key={i}
              className="pb-1 text-xs font-semibold text-chocolate-600"
            >
              {d}
            </span>
          ))}
          {Array.from({ length: vacios }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: huecos fijos
            <span key={`v${i}`} />
          ))}
          {Array.from({ length: dias }, (_, i) => {
            const v = aTexto(vista.a, vista.m, i + 1);
            const fuera = (min && v < min) || (max && v > max);
            const elegido = v === valor;
            return (
              <button
                key={v}
                type="button"
                disabled={Boolean(fuera)}
                aria-pressed={elegido}
                aria-label={legible(v)}
                onClick={() => elegir(v)}
                className={`grid aspect-square place-items-center rounded-full text-sm tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                  elegido
                    ? "bg-fucsia-700 font-semibold text-white"
                    : v === hoy
                      ? "font-semibold text-fucsia-700 ring-1 ring-fucsia-700/40 hover:bg-fucsia-50"
                      : "hover:bg-crema"
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between border-t border-chocolate/10 pt-2 text-sm font-semibold">
          <button
            type="button"
            onClick={() => elegir("")}
            className="rounded-full px-3 py-1.5 text-chocolate-600 hover:bg-crema"
          >
            Borrar
          </button>
          <button
            type="button"
            disabled={Boolean((min && hoy < min) || (max && hoy > max))}
            onClick={() => elegir(hoy)}
            className="rounded-full px-3 py-1.5 text-fucsia-700 hover:bg-fucsia-50 disabled:opacity-30"
          >
            Hoy
          </button>
        </div>
      </div>
    </>
  );
}
