"use client";

import { useRef, useSyncExternalStore } from "react";
import { formatearDolares } from "@/lib/dinero";

/**
 * «Arma tu pedido y envíalo por WhatsApp».
 *
 * El pedido vive solo en este navegador (localStorage): no se guarda en la
 * base, no cobra, no pide datos y no toca el stock. Al enviarlo se abre
 * WhatsApp con el detalle escrito; el local confirma disponibilidad y
 * total por ahí, como siempre.
 */

export type ItemPedido = {
  id: number;
  nombre: string;
  precioCentavos: number;
  cantidad: number;
};

const CLAVE = "rosinelda-pedido";
const VACIO: ItemPedido[] = [];
let cache: ItemPedido[] | null = null;
const oyentes = new Set<() => void>();

function leer(): ItemPedido[] {
  if (cache) return cache;
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    cache = Array.isArray(crudo)
      ? crudo.filter(
          (x): x is ItemPedido =>
            Number.isInteger(x?.id) &&
            typeof x?.nombre === "string" &&
            Number.isInteger(x?.precioCentavos) &&
            Number.isInteger(x?.cantidad) &&
            x.cantidad > 0,
        )
      : VACIO;
  } catch {
    cache = VACIO;
  }
  return cache;
}

function guardar(items: ItemPedido[]) {
  cache = items;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(items));
  } catch {}
  for (const o of oyentes) o();
}

function suscribir(o: () => void) {
  oyentes.add(o);
  // Otra pestaña cambió el pedido
  const alCambiar = (e: StorageEvent) => {
    if (e.key === CLAVE) {
      cache = null;
      o();
    }
  };
  addEventListener("storage", alCambiar);
  return () => {
    oyentes.delete(o);
    removeEventListener("storage", alCambiar);
  };
}

export function usePedido() {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}

export function cambiarCantidad(
  p: { id: number; nombre: string; precioCentavos: number },
  delta: number,
) {
  const items = leer();
  const actual = items.find((x) => x.id === p.id);
  const cantidad = Math.max(0, Math.min(20, (actual?.cantidad ?? 0) + delta));
  const resto = items.filter((x) => x.id !== p.id);
  guardar(
    cantidad === 0
      ? resto
      : actual
        ? items.map((x) =>
            x.id === p.id
              ? { ...x, cantidad, precioCentavos: p.precioCentavos }
              : x,
          )
        : [...items, { ...p, cantidad }],
  );
}

const totalDe = (items: ItemPedido[]) =>
  items.reduce((s, x) => s + x.precioCentavos * x.cantidad, 0);

/** El texto que se envía por WhatsApp. */
export function mensajeDePedido(items: ItemPedido[], nota: string) {
  const lineas = items.map(
    (x) =>
      `• ${x.cantidad} × ${x.nombre} (${formatearDolares(x.precioCentavos)} c/u)`,
  );
  const extra = nota.trim() ? `\n\nNota: ${nota.trim()}` : "";
  return `Hola, Rosinelda. Quisiera pedir:\n${lineas.join("\n")}\n\nTotal según la carta: ${formatearDolares(totalDe(items))}${extra}\n\n¿Me confirman si está disponible?`;
}

/** Dentro de la ficha: agregar el producto o cambiar cuántos van. */
export function AgregarAlPedido({
  p,
}: {
  p: { id: number; nombre: string; precioCentavos: number };
}) {
  const items = usePedido();
  const n = items.find((x) => x.id === p.id)?.cantidad ?? 0;
  if (n === 0)
    return (
      <button
        type="button"
        onClick={() => cambiarCantidad(p, 1)}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-cacao px-5 py-3.5 font-bold text-leche transition-transform active:scale-[0.98]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
        >
          <path d="M10 4v12M4 10h12" />
        </svg>
        Agregar a mi pedido
      </button>
    );
  return (
    <div className="mt-6 flex items-center justify-between gap-3 rounded-full bg-white/80 py-1.5 pr-1.5 pl-5">
      <p className="font-semibold">
        En tu pedido: <span className="tabular-nums">{n}</span>
      </p>
      <Contador
        nombre={p.nombre}
        n={n}
        menos={() => cambiarCantidad(p, -1)}
        mas={() => cambiarCantidad(p, 1)}
      />
    </div>
  );
}

function Contador({
  nombre,
  n,
  menos,
  mas,
}: {
  nombre: string;
  n: number;
  menos: () => void;
  mas: () => void;
}) {
  const boton =
    "grid size-10 place-items-center rounded-full bg-cacao text-leche text-xl font-bold leading-none transition-transform active:scale-90 disabled:opacity-40";
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={menos}
        aria-label={`Quitar un ${nombre}`}
        className={boton}
      >
        −
      </button>
      <span className="w-6 text-center font-bold tabular-nums">{n}</span>
      <button
        type="button"
        onClick={mas}
        disabled={n >= 20}
        aria-label={`Agregar otro ${nombre}`}
        className={boton}
      >
        +
      </button>
    </div>
  );
}

/**
 * El botón flotante «Mi pedido» (abajo a la izquierda, lejos del botón
 * Arriba) y la hoja con el detalle para enviarlo por WhatsApp.
 */
export function MiPedido({ whatsapp }: { whatsapp: string | null }) {
  const items = usePedido();
  const hoja = useRef<HTMLDialogElement>(null);
  const nota = useRef<HTMLTextAreaElement>(null);
  const cuantos = items.reduce((s, x) => s + x.cantidad, 0);
  const numero = (whatsapp ?? "").replace(/\D/g, "");
  if (!numero) return null;

  const enviar = () => {
    const texto = mensajeDePedido(items, nota.current?.value ?? "");
    window.open(
      `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`,
      "_blank",
      "noopener",
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => hoja.current?.showModal()}
        aria-haspopup="dialog"
        className={`fixed bottom-5 left-4 z-50 flex items-center gap-2.5 rounded-full bg-cacao py-2 pr-5 pl-2 font-bold text-leche shadow-[0_14px_30px_-12px_rgb(0_0_0/0.6)] transition-[opacity,translate] duration-300 sm:bottom-6 sm:left-6 ${cuantos ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}
        tabIndex={cuantos ? 0 : -1}
      >
        <span className="grid size-10 place-items-center rounded-full bg-fucsia-700 tabular-nums">
          {cuantos}
        </span>
        <span>
          Mi pedido
          <span className="ml-2 font-normal text-leche/80 tabular-nums">
            {formatearDolares(totalDe(items))}
          </span>
        </span>
      </button>

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: tocar fuera cierra; con teclado cierra Escape (diálogo nativo) */}
      <dialog
        ref={hoja}
        aria-labelledby="titulo-mi-pedido"
        onClick={(e) => {
          if (e.target === e.currentTarget) hoja.current?.close();
        }}
        className="ficha m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-[2rem] bg-crema p-0 text-cacao shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] backdrop:bg-cacao/55 backdrop:backdrop-blur-sm"
      >
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="titulo-mi-pedido"
                className="text-4xl leading-none font-black"
              >
                Mi pedido
              </h2>
              <p className="mt-2 text-chocolate-700">
                Lo enviamos por WhatsApp y el local te confirma. Aquí no se
                cobra nada.
              </p>
            </div>
            <button
              type="button"
              onClick={() => hoja.current?.close()}
              aria-label="Cerrar"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-white shadow-md"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
                <path
                  d="M4 4l12 12M16 4L4 16"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          {items.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-white/70 px-4 py-3">
              Aún no hay nada. Abre un producto de la carta y toca «Agregar a mi
              pedido».
            </p>
          ) : (
            <>
              <ul className="mt-6 divide-y divide-cacao/10 rounded-2xl bg-white/80 px-4">
                {items.map((x) => (
                  <li
                    key={x.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="leading-tight font-semibold">{x.nombre}</p>
                      <p className="text-sm text-chocolate-600 tabular-nums">
                        {formatearDolares(x.precioCentavos * x.cantidad)}
                      </p>
                    </div>
                    <Contador
                      nombre={x.nombre}
                      n={x.cantidad}
                      menos={() => cambiarCantidad(x, -1)}
                      mas={() => cambiarCantidad(x, 1)}
                    />
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-baseline justify-between px-1">
                <span className="font-semibold">Total según la carta</span>
                <span className="font-titulo text-3xl font-black tabular-nums">
                  {formatearDolares(totalDe(items))}
                </span>
              </p>
              <label className="mt-4 block px-1">
                <span className="font-semibold">Nota (opcional)</span>
                <textarea
                  ref={nota}
                  rows={2}
                  maxLength={200}
                  placeholder="Por ejemplo: para llevar, paso a las 5"
                  className="mt-1.5 block w-full resize-none rounded-2xl border border-cacao/15 bg-white px-4 py-2.5"
                />
              </label>
              <button
                type="button"
                onClick={enviar}
                className="boton-whatsapp mt-5 w-full justify-center py-3.5 text-lg"
              >
                Enviar por WhatsApp
              </button>
              <button
                type="button"
                onClick={() => guardar([])}
                className="mt-3 w-full rounded-full py-2 font-semibold text-chocolate-700 underline-offset-4 hover:underline"
              >
                Vaciar pedido
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
