"use client";

import { useEffect, useRef, useState } from "react";
import { formatearDolares } from "@/lib/dinero";
import { colorDeSabor, DibujoHelado, urlRecorte } from "./dibujo-helado";
import type { ProductoCaja } from "./pedido";

const MAXIMO_BOLAS: Record<string, number> = { Cono: 3 };
const MAXIMO_POR_DEFECTO = 4;

const PASOS = ["Base", "Bolas", "Encima", "Listo"] as const;

const sinPrefijo = (nombre: string) => nombre.replace(/^Bola de /i, "");

/**
 * Armar un helado, guiado paso a paso: base → bolas → encima → revisar.
 * El dibujo se construye mientras se elige y el precio se suma al
 * momento. Al agregarlo, va al pedido como un solo helado; cada parte
 * descuenta su propio inventario al cobrar.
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
  const [paso, setPaso] = useState(0);
  const [direccion, setDireccion] = useState<"adelante" | "atras">("adelante");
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
  const nombre = (id: number) => porId.get(id)?.nombre ?? "";

  /** Cuántas más se pueden usar de un producto, contando el pedido y este helado. */
  const quedan = (p: ProductoCaja) =>
    p.estado === "agotado"
      ? 0
      : p.porciones -
        (usados.get(p.id) ?? 0) -
        partes.filter((id) => id === p.id).length;

  /** Hasta qué paso se puede llegar con lo elegido. */
  const alcanzable = baseId === null ? 0 : bolas.length === 0 ? 1 : 3;

  const ir = (n: number) => {
    setDireccion(n > paso ? "adelante" : "atras");
    setPaso(n);
  };

  const reiniciar = () => {
    setPaso(0);
    setBaseId(null);
    setBolas([]);
    setEncima([]);
  };

  const cerrar = () => {
    reiniciar();
    alCerrar();
  };

  const siguiente =
    paso === 1
      ? {
          texto:
            bolas.length === 0
              ? "Elige al menos una bola"
              : "Siguiente: encima",
          listo: bolas.length > 0,
        }
      : paso === 2
        ? {
            texto:
              encima.length === 0 ? "Sin nada encima" : "Siguiente: revisar",
            listo: true,
          }
        : null;

  return (
    <dialog
      ref={dialogo}
      onClose={cerrar}
      aria-labelledby="titulo-armar"
      className="m-auto h-[100dvh] max-h-[100dvh] w-full max-w-5xl overflow-hidden bg-crema p-0 text-chocolate backdrop:bg-velo/55 open:animate-[aparecer_0.25s_var(--ease-suave)] sm:h-[min(44rem,92dvh)] sm:rounded-[2rem]"
    >
      <div className="grid h-full grid-rows-[auto_1fr_auto] md:grid-cols-[minmax(0,22rem)_1fr] md:grid-rows-[auto_1fr_auto]">
        {/* Mostrador: el helado que se va armando */}
        <div className="relative flex items-end gap-4 overflow-hidden bg-fucsia-50 px-4 pt-3 md:row-span-3 md:flex-col md:items-stretch md:justify-between md:p-8">
          <div className="hidden md:block">
            <p className="text-sm font-semibold tracking-wide text-fucsia-700 uppercase">
              Rosinelda
            </p>
            <h2 id="titulo-armar" className="text-4xl leading-none">
              Armar helado
            </h2>
          </div>
          {/* el mostrador donde se apoya el helado */}
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-8 bg-crema-300/70 md:h-24"
          />
          <div className="relative h-36 w-28 shrink-0 md:mx-auto md:h-[22rem] md:w-64">
            <DibujoHelado
              base={base?.nombre ?? null}
              bolas={bolas.map(nombre)}
              encima={encima.map(nombre)}
            />
          </div>
          <div className="relative min-w-0 pb-3 md:pb-0 md:text-center">
            <h2 className="text-2xl leading-tight md:hidden">Armar helado</h2>
            <p className="font-titulo text-4xl tabular-nums md:text-5xl">
              {formatearDolares(total)}
            </p>
            <p className="text-xs text-chocolate-600">más IVA</p>
          </div>
        </div>

        {/* Pasos */}
        <nav
          aria-label="Pasos"
          className="border-b border-chocolate/10 px-4 py-3 md:px-8 md:pt-8"
        >
          <ol className="flex items-center gap-1">
            {PASOS.map((t, i) => {
              const hecho = i < paso;
              const actual = i === paso;
              return (
                <li key={t} className="flex min-w-0 flex-1 items-center gap-1">
                  <button
                    type="button"
                    disabled={i > alcanzable}
                    onClick={() => ir(i)}
                    aria-current={actual ? "step" : undefined}
                    className="flex min-w-0 items-center gap-2 rounded-full py-1 pr-2 text-sm font-semibold disabled:cursor-not-allowed"
                  >
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-xs tabular-nums transition-colors ${
                        actual
                          ? "bg-fucsia-700 text-white"
                          : hecho
                            ? "bg-chocolate text-crema"
                            : "bg-crema-300 text-chocolate-600"
                      }`}
                    >
                      {hecho ? "✓" : i + 1}
                    </span>
                    <span
                      className={`hidden truncate sm:inline ${actual ? "" : "text-chocolate-600"}`}
                    >
                      {t}
                    </span>
                  </button>
                  {i < PASOS.length - 1 && (
                    <span
                      aria-hidden
                      className={`h-0.5 min-w-3 flex-1 rounded-full ${hecho ? "bg-chocolate" : "bg-crema-300"}`}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="overflow-y-auto px-4 py-5 md:px-8">
          <div
            key={paso}
            className={
              direccion === "adelante"
                ? "animate-[paso-adelante_0.3s_var(--ease-suave)_both]"
                : "animate-[paso-atras_0.3s_var(--ease-suave)_both]"
            }
          >
            {paso === 0 && (
              <section aria-labelledby="paso-base">
                <h3 id="paso-base" className="text-2xl">
                  ¿En qué lo sirvo?
                </h3>
                <p className="mt-1 text-chocolate-600">
                  Toca la base y sigues con los sabores.
                </p>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {bases.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={baseId === p.id}
                      disabled={baseId !== p.id && quedan(p) <= 0}
                      onClick={() => {
                        setBaseId(p.id);
                        setBolas((b) =>
                          b.slice(
                            0,
                            MAXIMO_BOLAS[p.nombre] ?? MAXIMO_POR_DEFECTO,
                          ),
                        );
                        ir(1);
                      }}
                      className="opcion flex flex-col items-center p-3 pb-4 text-center"
                    >
                      <span className="block h-24 w-20 sm:h-32 sm:w-24">
                        <DibujoHelado
                          base={p.nombre}
                          bolas={[]}
                          encima={[]}
                          animar={false}
                          decorativo
                        />
                      </span>
                      <span className="mt-2 leading-tight">{p.nombre}</span>
                      <span className="text-sm font-normal text-chocolate-600 tabular-nums">
                        {formatearDolares(p.precioCentavos)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {paso === 1 && (
              <section aria-labelledby="paso-bolas">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3 id="paso-bolas" className="text-2xl">
                      Las bolas
                    </h3>
                    <p className="mt-1 text-chocolate-600">
                      {bolas.length} de {maximo}
                      {base ? ` en ${base.nombre.toLowerCase()}` : ""} · se
                      puede repetir sabor
                    </p>
                  </div>
                  {bolas.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBolas((b) => b.slice(0, -1))}
                      className="text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
                    >
                      Quitar la de arriba
                    </button>
                  )}
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {sabores.map((p) => {
                    const n = bolas.filter((id) => id === p.id).length;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-elegida={n > 0}
                        disabled={bolas.length >= maximo || quedan(p) <= 0}
                        onClick={() => setBolas((b) => [...b, p.id])}
                        aria-label={`Bola de ${sinPrefijo(p.nombre)}${n ? `, van ${n}` : ""}`}
                        className="opcion flex items-center gap-2.5 px-3 py-2.5 text-sm"
                      >
                        <Recorte
                          nombre={p.nombre}
                          color={colorDeSabor(p.nombre)}
                        />
                        <span className="min-w-0 flex-1 truncate first-letter:uppercase">
                          {sinPrefijo(p.nombre)}
                        </span>
                        {n > 0 && (
                          <span className="grid size-6 place-items-center rounded-full bg-fucsia-700 text-xs text-white tabular-nums">
                            {n}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {paso === 2 && (
              <section aria-labelledby="paso-encima">
                <h3 id="paso-encima" className="text-2xl">
                  ¿Algo encima?
                </h3>
                <p className="mt-1 text-chocolate-600">
                  Salsas, crema o algo crocante. Es opcional.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
                            elegido
                              ? e.filter((id) => id !== p.id)
                              : [...e, p.id],
                          )
                        }
                        className="opcion flex items-center gap-2.5 px-3 py-2.5 text-sm"
                      >
                        <Recorte nombre={p.nombre} />
                        <span className="min-w-0 flex-1 text-left leading-tight">
                          {p.nombre}
                          <span className="mt-0.5 block font-normal text-chocolate-600 tabular-nums">
                            +{formatearDolares(p.precioCentavos)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {paso === 3 && (
              <section aria-labelledby="paso-listo">
                <h3 id="paso-listo" className="text-2xl">
                  Así queda
                </h3>
                <ul className="mt-4 divide-y divide-dashed divide-chocolate/15 rounded-2xl bg-papel px-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
                  {[...new Set(partes)].map((id) => {
                    const n = partes.filter((x) => x === id).length;
                    const p = porId.get(id);
                    if (!p) return null;
                    return (
                      <li
                        key={id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <span>
                          {p.nombre}
                          {n > 1 && (
                            <span className="text-chocolate-600"> ×{n}</span>
                          )}
                        </span>
                        <span className="tabular-nums">
                          {formatearDolares(p.precioCentavos * n)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <button
                  type="button"
                  onClick={() => ir(1)}
                  className="mt-3 text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
                >
                  Cambiar algo
                </button>
              </section>
            )}
          </div>
        </div>

        {/* Acciones */}
        <div className="flex items-center gap-2 border-t border-chocolate/10 bg-crema px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:col-start-2 md:px-8">
          {paso === 0 ? (
            <button type="button" onClick={cerrar} className="boton-suave">
              Cancelar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => ir(paso - 1)}
              className="boton-suave"
            >
              Atrás
            </button>
          )}
          {siguiente && (
            <button
              type="button"
              disabled={!siguiente.listo}
              onClick={() => ir(paso + 1)}
              className="boton-principal ml-auto"
            >
              {siguiente.texto}
            </button>
          )}
          {paso === 3 && (
            <button
              type="button"
              onClick={() => {
                alAgregar(partes);
                cerrar();
              }}
              className="boton-principal ml-auto"
            >
              Agregar al pedido · {formatearDolares(total)}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** La foto recortada del sabor o del topping, en pequeño. */
function Recorte({ nombre, color }: { nombre: string; color?: string }) {
  const url = urlRecorte(nombre);
  if (!url)
    return (
      <span
        aria-hidden
        className="size-9 shrink-0 rounded-full"
        style={{ background: color ?? "var(--color-crema-300)" }}
      />
    );
  return (
    // biome-ignore lint/performance/noImgElement: recorte pequeño ya optimizado en Blob
    <img
      src={url}
      alt=""
      width={40}
      height={40}
      loading="lazy"
      className="size-10 shrink-0 object-contain drop-shadow-[0_3px_3px_rgb(61_28_12/0.25)]"
    />
  );
}
