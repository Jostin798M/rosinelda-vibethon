"use client";

import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import type { EstadoAccion } from "@/lib/acciones";
import { deshacerAccion, eliminarSeleccionAccion } from "./deshacer-acciones";

/**
 * Selección de varios productos o insumos en Bodega para eliminarlos de
 * una vez, y los botones Deshacer / Rehacer (también Ctrl+Z y
 * Ctrl+Shift+Z). Las claves son «p:<id>» (producto), «i:<id>» (insumo)
 * y «u:<id>» (usuario). Sirve igual en Usuarios (area="usuarios"), que
 * tiene su propio Deshacer.
 */
type Contexto = {
  activa: boolean;
  puede: boolean;
  elegidos: Map<string, string>;
  alternar: (clave: string, nombre: string) => void;
  avisar: (e: EstadoAccion) => void;
};
const Ctx = createContext<Contexto | null>(null);

export function SeleccionBodega({
  puede,
  deshacer,
  rehacer,
  area = "bodega",
  children,
}: {
  area?: "bodega" | "usuarios";
  /** Puede eliminar (y deshacer) en esta bodega. */
  puede: boolean;
  /** Resumen de lo que se puede deshacer o rehacer, o null. */
  deshacer: string | null;
  rehacer: string | null;
  children: ReactNode;
}) {
  const [activa, setActiva] = useState(false);
  const [elegidos, setElegidos] = useState(() => new Map<string, string>());
  const [aviso, setAviso] = useState<EstadoAccion | null>(null);
  const [enCurso, empezar] = useTransition();
  const dialogo = useRef<HTMLDialogElement>(null);

  const avisar = (e: EstadoAccion) => setAviso(e);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(t);
  }, [aviso]);

  const alternar = (clave: string, nombre: string) =>
    setElegidos((m) => {
      const n = new Map(m);
      if (n.has(clave)) n.delete(clave);
      else n.set(clave, nombre);
      return n;
    });
  const salir = () => {
    setActiva(false);
    setElegidos(new Map());
  };

  const mover = (para: "deshacer" | "rehacer") =>
    empezar(async () => avisar(await deshacerAccion(para, area)));

  // Ctrl+Z / Ctrl+Shift+Z (o Cmd en Mac), salvo escribiendo en un campo.
  const atajo = useRef(mover);
  useEffect(() => {
    atajo.current = mover;
  });
  useEffect(() => {
    if (!puede) return;
    const tecla = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      atajo.current(e.shiftKey ? "rehacer" : "deshacer");
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [puede]);

  const eliminar = () =>
    empezar(async () => {
      const sel = {
        productos: [] as number[],
        insumos: [] as number[],
        usuarios: [] as string[],
      };
      for (const clave of elegidos.keys()) {
        const [tipo, id = ""] = clave.split(/:(.*)/);
        if (tipo === "u") sel.usuarios.push(id);
        else (tipo === "p" ? sel.productos : sel.insumos).push(Number(id));
      }
      const r = await eliminarSeleccionAccion(sel);
      avisar(r);
      if (r.ok) {
        dialogo.current?.close();
        salir();
      }
    });

  const nombres = [...elegidos.values()];
  const boton =
    "inline-flex h-10 items-center gap-2 rounded-full border border-chocolate/15 px-4 text-sm font-semibold transition-colors hover:border-chocolate/40 disabled:opacity-40 disabled:hover:border-chocolate/15";

  return (
    <Ctx value={{ activa, puede, elegidos, alternar, avisar }}>
      {puede && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={activa}
            onClick={() => (activa ? salir() : setActiva(true))}
            className={`${boton} aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema`}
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
              <rect x="3" y="3" width="14" height="14" rx="4" />
              <path d="m7 10 2 2 4-4" />
            </svg>
            {activa ? "Terminar selección" : "Seleccionar"}
          </button>
          <span className="mx-1 h-6 w-px bg-chocolate/15" />
          <button
            type="button"
            disabled={!deshacer || enCurso}
            onClick={() => mover("deshacer")}
            title={
              deshacer ? `Deshacer: ${deshacer} (Ctrl+Z)` : "Nada que deshacer"
            }
            className={boton}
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
              <path d="M7.5 5 3.5 9l4 4" />
              <path d="M3.5 9h8a5 5 0 0 1 0 10H9" />
            </svg>
            Deshacer
          </button>
          <button
            type="button"
            disabled={!rehacer || enCurso}
            onClick={() => mover("rehacer")}
            title={
              rehacer
                ? `Rehacer: ${rehacer} (Ctrl+Shift+Z)`
                : "Nada que rehacer"
            }
            className={boton}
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
              <path d="m12.5 5 4 4-4 4" />
              <path d="M16.5 9h-8a5 5 0 0 0 0 10H11" />
            </svg>
            Rehacer
          </button>
          {deshacer && (
            <span className="text-sm text-chocolate-600 max-sm:hidden">
              Último: {deshacer.toLowerCase()}
            </span>
          )}
        </div>
      )}

      {children}

      {/* Barra de la selección */}
      {activa && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-full bg-chocolate py-2 pr-2 pl-5 text-crema shadow-[0_16px_40px_-16px_rgb(0_0_0/0.6)]">
            <span className="text-sm font-semibold tabular-nums">
              {elegidos.size === 0
                ? "Toca las tarjetas para elegir"
                : elegidos.size === 1
                  ? "1 elegido"
                  : `${elegidos.size} elegidos`}
            </span>
            <button
              type="button"
              disabled={elegidos.size === 0}
              onClick={() => dialogo.current?.showModal()}
              className="h-10 rounded-full bg-rojo px-4 text-sm font-semibold text-white disabled:opacity-40"
            >
              Eliminar
            </button>
            <button
              type="button"
              onClick={salir}
              className="h-10 rounded-full px-4 text-sm font-semibold hover:bg-crema/10"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <dialog
        ref={dialogo}
        aria-label="Eliminar lo elegido"
        className="m-auto w-[min(100%-2rem,28rem)] rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        <div className="space-y-4 p-6">
          <h2 className="text-2xl">
            ¿Eliminar{" "}
            {nombres.length === 1
              ? nombres[0]
              : `${nombres.length} ${area === "usuarios" ? "usuarios" : "elementos"}`}
            ?
          </h2>
          {nombres.length > 1 && (
            <p className="text-chocolate-600">
              {nombres.slice(0, 6).join(", ")}
              {nombres.length > 6 ? ` y ${nombres.length - 6} más` : ""}.
            </p>
          )}
          <p className="text-sm text-chocolate-600">
            {area === "usuarios"
              ? nombres.length === 1
                ? "Ya no podrá entrar al panel. Sus ventas y cierres de caja se quedan como están."
                : "Ya no podrán entrar al panel. Sus ventas y cierres de caja se quedan como están."
              : "Las facturas y el historial que los nombran se quedan como están."}{" "}
            Si te equivocas, puedes deshacerlo con «Deshacer» (Ctrl+Z).
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="h-11 rounded-full px-5 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={enCurso}
              onClick={eliminar}
              className="h-11 rounded-full bg-rojo px-5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
            >
              {enCurso ? "Eliminando…" : "Sí, eliminar"}
            </button>
          </div>
        </div>
      </dialog>

      {/* Aviso de lo que pasó */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4"
      >
        {aviso?.mensaje && (
          <p
            key={aviso.vez}
            className={`pointer-events-auto max-w-md rounded-2xl px-5 py-3 text-sm font-semibold shadow-[0_16px_40px_-16px_rgb(0_0_0/0.5)] animate-[aparecer_0.2s_var(--ease-suave)] ${
              aviso.ok ? "bg-verde text-crema" : "bg-rojo text-white"
            }`}
          >
            {aviso.mensaje}
          </p>
        )}
      </div>
    </Ctx>
  );
}

/**
 * Capa sobre una tarjeta mientras se selecciona: tocarla la elige (en vez
 * de abrirla) y muestra la marca. Fuera de la selección no dibuja nada.
 */
export function CasillaSeleccion({
  clave,
  nombre,
}: {
  clave: string;
  nombre: string;
}) {
  const ctx = use(Ctx);
  if (!ctx?.activa) return null;
  const elegido = ctx.elegidos.has(clave);
  return (
    <button
      type="button"
      aria-pressed={elegido}
      aria-label={`${elegido ? "Quitar" : "Elegir"} ${nombre}`}
      onClick={() => ctx.alternar(clave, nombre)}
      className={`absolute inset-0 z-10 rounded-2xl transition-colors ${
        elegido
          ? "bg-chocolate/15 ring-4 ring-chocolate ring-inset"
          : "hover:bg-chocolate/5"
      }`}
    >
      <span
        className={`absolute top-2 right-2 grid size-8 place-items-center rounded-full border-2 ${
          elegido
            ? "border-chocolate bg-chocolate text-crema"
            : "border-chocolate/40 bg-papel/90"
        }`}
      >
        {elegido && (
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m5 10 3.5 3.5L15 7" />
          </svg>
        )}
      </span>
    </button>
  );
}
