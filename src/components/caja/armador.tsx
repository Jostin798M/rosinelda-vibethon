"use client";

import { useEffect, useRef, useState } from "react";
import { formatearDolares } from "@/lib/dinero";
import { colorDeSabor, DibujoHelado } from "./dibujo-helado";
import type { ProductoCaja } from "./pedido";

const MAXIMO_BOLAS: Record<string, number> = { Cono: 3 };
const MAXIMO_POR_DEFECTO = 4;

/**
 * Armar un helado: se elige la base, las bolas (se puede repetir sabor)
 * y lo de encima. El dibujo se construye a medida que se toca. Al
 * agregarlo, va al pedido como un solo helado; cada parte descuenta su
 * propio inventario al cobrar.
 */
export function ArmadorHelado({
  productos,
  usados,
  abierto,
  alCerrar,
  alAgregar,
}: {
  productos: ProductoCaja[];
  /** Lo que ya está en el pedido, para no pasarse del stock. */
  usados: Map<number, number>;
  abierto: boolean;
  alCerrar: () => void;
  alAgregar: (partes: number[]) => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [baseId, setBaseId] = useState<number | null>(null);
  const [bolas, setBolas] = useState<number[]>([]);
  const [encima, setEncima] = useState<number[]>([]);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  const bases = productos.filter((p) => p.categoriaSlug === "conos");
  const sabores = productos.filter((p) => p.categoriaSlug === "sabores");
  const toppings = productos.filter((p) => p.categoriaSlug === "toppings");
  const porId = new Map(productos.map((p) => [p.id, p]));
  const base = baseId === null ? null : porId.get(baseId);
  const maximo = base
    ? (MAXIMO_BOLAS[base.nombre] ?? MAXIMO_POR_DEFECTO)
    : MAXIMO_POR_DEFECTO;
  const partes = [...(baseId === null ? [] : [baseId]), ...bolas, ...encima];
  const total = partes.reduce(
    (s, id) => s + (porId.get(id)?.precioCentavos ?? 0),
    0,
  );

  /** Cuántas más se pueden usar de un producto, contando el pedido y este helado. */
  const quedan = (p: ProductoCaja) =>
    p.estado === "agotado"
      ? 0
      : p.porciones -
        (usados.get(p.id) ?? 0) -
        partes.filter((id) => id === p.id).length;

  const reiniciar = () => {
    setBaseId(null);
    setBolas([]);
    setEncima([]);
  };

  const opcion =
    "flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-sm font-semibold transition-[transform,border-color,background-color] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <dialog
      ref={dialogo}
      onClose={alCerrar}
      aria-labelledby="titulo-armar"
      className="m-auto h-[100dvh] max-h-[100dvh] w-full max-w-4xl overflow-hidden bg-crema p-0 text-chocolate backdrop:bg-chocolate/50 open:animate-[aparecer_0.25s_var(--ease-suave)] sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl"
    >
      <div className="grid h-full grid-rows-[auto_1fr_auto] sm:grid-cols-[18rem_1fr] sm:grid-rows-[1fr_auto]">
        {/* El helado que se va armando */}
        <div className="flex items-center gap-4 border-b border-chocolate/10 bg-fucsia-50 px-4 py-3 sm:row-span-2 sm:flex-col sm:justify-center sm:border-r sm:border-b-0 sm:p-6">
          <div className="h-36 w-28 shrink-0 sm:h-80 sm:w-60">
            <DibujoHelado
              base={base?.nombre ?? null}
              bolas={bolas.map((id) => porId.get(id)?.nombre ?? "")}
              encima={encima.map((id) => porId.get(id)?.nombre ?? "")}
            />
          </div>
          <div className="min-w-0 sm:text-center">
            <h2 id="titulo-armar" className="text-2xl">
              Armar helado
            </h2>
            <p className="font-titulo text-3xl tabular-nums">
              {formatearDolares(total)}
            </p>
            <p className="text-xs text-chocolate-600">Antes de IVA</p>
          </div>
        </div>

        {/* Pasos */}
        <div className="space-y-6 overflow-y-auto p-4 sm:p-6">
          <section aria-labelledby="paso-base" className="space-y-2">
            <h3 id="paso-base" className="text-lg">
              1. Base
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {bases.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={baseId === p.id}
                  disabled={baseId !== p.id && quedan(p) <= 0}
                  onClick={() => {
                    setBaseId(p.id);
                    const max = MAXIMO_BOLAS[p.nombre] ?? MAXIMO_POR_DEFECTO;
                    setBolas((b) => b.slice(0, max));
                  }}
                  className={`${opcion} flex-col items-start border-chocolate/15 bg-white aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema`}
                >
                  {p.nombre}
                  <span className="text-xs font-normal opacity-80">
                    {formatearDolares(p.precioCentavos)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="paso-bolas" className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id="paso-bolas" className="text-lg">
                2. Bolas{" "}
                <span className="font-sans text-sm text-chocolate-600">
                  {bolas.length} de {maximo}
                </span>
              </h3>
              {bolas.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBolas((b) => b.slice(0, -1))}
                  className="text-sm font-semibold text-chocolate-600 underline-offset-4 hover:underline"
                >
                  Quitar la de arriba
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {sabores.map((p) => {
                const n = bolas.filter((id) => id === p.id).length;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={bolas.length >= maximo || quedan(p) <= 0}
                    onClick={() => setBolas((b) => [...b, p.id])}
                    aria-label={`Bola de ${p.nombre.replace(/^Bola de /i, "")}${n ? `, van ${n}` : ""}`}
                    className={`${opcion} ${n ? "border-fucsia-700 bg-fucsia-50" : "border-chocolate/15 bg-white hover:border-chocolate/40"}`}
                  >
                    <span
                      aria-hidden
                      className="size-5 shrink-0 rounded-full border border-chocolate/10"
                      style={{ backgroundColor: colorDeSabor(p.nombre) }}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {p.nombre.replace(/^Bola de /i, "")}
                    </span>
                    {n > 0 && (
                      <span className="tabular-nums text-fucsia-700">×{n}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="paso-encima" className="space-y-2">
            <h3 id="paso-encima" className="text-lg">
              3. Encima{" "}
              <span className="font-sans text-sm text-chocolate-600">
                opcional
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {toppings.map((p) => {
                const elegido = encima.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={elegido}
                    disabled={!elegido && quedan(p) <= 0}
                    onClick={() =>
                      setEncima((e) =>
                        elegido ? e.filter((id) => id !== p.id) : [...e, p.id],
                      )
                    }
                    className={`${opcion} justify-between border-chocolate/15 bg-white aria-pressed:border-fucsia-700 aria-pressed:bg-fucsia-50`}
                  >
                    {p.nombre}
                    <span className="text-xs font-normal text-chocolate-600">
                      +{formatearDolares(p.precioCentavos)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Acciones */}
        <div className="flex items-center gap-2 border-t border-chocolate/10 bg-crema p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:col-start-2 sm:px-6">
          <button
            type="button"
            onClick={() => {
              reiniciar();
              alCerrar();
            }}
            className="rounded-full px-4 py-3 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={baseId === null || bolas.length === 0}
            onClick={() => {
              alAgregar(partes);
              reiniciar();
              alCerrar();
            }}
            className="ml-auto h-12 rounded-full bg-fucsia-700 px-6 font-semibold text-white transition-[transform,background-color] hover:bg-fucsia active:scale-[0.98] disabled:opacity-40"
          >
            {baseId === null
              ? "Elige la base"
              : bolas.length === 0
                ? "Elige al menos una bola"
                : `Agregar · ${formatearDolares(total)}`}
          </button>
        </div>
      </div>
    </dialog>
  );
}
