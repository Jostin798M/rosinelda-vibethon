"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { AvisoPendiente } from "@/datos/avisos";
import { avisosAccion, marcarVistoAccion } from "./acciones";
import { AvisosTelefono } from "./avisos-telefono";

type Pendientes = { avisos: AvisoPendiente[]; total: number };

/** Cada cuánto pregunta si hay avisos nuevos (solo con la pestaña a la vista). */
const CADA_MS = 10_000;

/** Un aviso cuenta como nuevo también cuando caja lo vuelve a pedir. */
const claveDe = (a: AvisoPendiente) => `${a.id}:${a.veces}`;

/**
 * Un «din-don» corto y suave, hecho en el navegador (sin archivo). Si el
 * navegador no deja sonar todavía (nadie tocó la página), no pasa nada.
 */
function sonar() {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const t = ctx.currentTime;
    for (const [i, hz] of [880, 660].entries()) {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = hz;
      const empieza = t + i * 0.18;
      vol.gain.setValueAtTime(0.0001, empieza);
      vol.gain.exponentialRampToValueAtTime(0.25, empieza + 0.02);
      vol.gain.exponentialRampToValueAtTime(0.0001, empieza + 0.5);
      osc.connect(vol).connect(ctx.destination);
      osc.start(empieza);
      osc.stop(empieza + 0.55);
    }
    setTimeout(() => ctx.close().catch(() => {}), 1200);
  } catch {}
}

const relativo = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
function hace(fecha: Date) {
  const min = Math.round((Date.now() - new Date(fecha).getTime()) / 60_000);
  if (min < 1) return "Ahora mismo";
  if (min < 60) return relativo.format(-min, "minute");
  const horas = Math.round(min / 60);
  if (horas < 24) return relativo.format(-horas, "hour");
  return relativo.format(-Math.round(horas / 24), "day");
}

function IconoCampana({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9M10 20a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

/**
 * Círculo de color: rojo si falta dinero, amarillo si sobra; una caja
 * fucsia si piden reponer un producto (con cuántas veces lo pidieron).
 */
function Marca({ aviso }: { aviso: AvisoPendiente }) {
  if (aviso.tipo === "reposicion")
    return (
      <span
        aria-hidden="true"
        className="relative grid size-9 shrink-0 place-items-center rounded-full bg-fucsia/15 text-fucsia-700"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 8 12 3 3 8v8l9 5 9-5ZM3 8l9 5 9-5M12 13v8" />
        </svg>
        {aviso.veces > 1 && (
          <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-fucsia-700 text-[0.65rem] font-bold text-white">
            {aviso.veces}
          </span>
        )}
      </span>
    );
  if (aviso.tipo === "quitado")
    return (
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-chocolate/10 font-titulo text-lg text-chocolate"
      >
        ×
      </span>
    );
  const falta = (aviso.diferenciaCentavos ?? 0) < 0;
  return (
    <span
      aria-hidden="true"
      className={`grid size-9 shrink-0 place-items-center rounded-full font-titulo text-lg ${falta ? "bg-rojo/15 text-rojo" : "bg-amarillo/30 text-chocolate"}`}
    >
      {falta ? "−" : "+"}
    </span>
  );
}

/**
 * Campana de avisos para administración. Muestra cuántos hay sin ver;
 * al tocarla, la lista. Un cierre que no cuadró lleva a «Revisar» y
 * sigue en la lista hasta que se da (o no) el visto bueno. Pregunta cada 20 s
 * (y al cambiar de página) si llegó algo; si llega algo nuevo mientras
 * está abierto el panel, suena la campana y sale un aviso abajo.
 */
export function Campana({
  inicial,
  oscura = false,
}: {
  inicial: Pendientes;
  /** En la barra oscura del celular: como el botón de modo oscuro. */
  oscura?: boolean;
}) {
  const [datos, setDatos] = useState(inicial);
  const [abierta, setAbierta] = useState(false);
  const [nuevo, setNuevo] = useState<AvisoPendiente | null>(null);
  const [, iniciar] = useTransition();
  const conocidos = useRef(new Set(inicial.avisos.map(claveDe)));
  const raiz = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const recibir = useCallback((r: Pendientes | null) => {
    if (!r) return;
    const llegaron = r.avisos.filter((a) => !conocidos.current.has(claveDe(a)));
    for (const a of r.avisos) conocidos.current.add(claveDe(a));
    if (llegaron.length > 0) {
      setNuevo(llegaron[0]);
      sonar();
    }
    setDatos(r);
  }, []);

  const consultar = useCallback(() => {
    // Hay una campana para celular y otra para computador: solo pregunta
    // la que se ve. (offsetParent no sirve: la barra es fija y siempre
    // da null, así que nunca preguntaba.)
    const el = raiz.current;
    if (document.hidden || !el || el.getClientRects().length === 0) return;
    avisosAccion()
      .then(recibir)
      .catch(() => {});
  }, [recibir]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: también al cambiar de página
  useEffect(() => {
    consultar();
  }, [pathname, consultar]);

  useEffect(() => {
    const id = setInterval(consultar, CADA_MS);
    document.addEventListener("visibilitychange", consultar);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", consultar);
    };
  }, [consultar]);

  // El aviso de abajo se va solo a los 10 s.
  useEffect(() => {
    if (!nuevo) return;
    const id = setTimeout(() => setNuevo(null), 10_000);
    return () => clearTimeout(id);
  }, [nuevo]);

  // Se cierra al tocar fuera, con Escape o al bajar por la página (si no,
  // queda flotando encima de lo que se está mirando).
  useEffect(() => {
    if (!abierta) return;
    const inicio = window.scrollY;
    const desplazar = (e: Event) => {
      // Desplazarse dentro del propio panel no lo cierra.
      if (raiz.current?.contains(e.target as Node)) return;
      if (e.target !== document || Math.abs(window.scrollY - inicio) > 40)
        setAbierta(false);
    };
    const fuera = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAbierta(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierta(false);
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    document.addEventListener("scroll", desplazar, {
      capture: true,
      passive: true,
    });
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("scroll", desplazar, { capture: true });
    };
  }, [abierta]);

  const marcar = (id?: number) => {
    // Se quita de la lista al instante; el servidor confirma después.
    setDatos((d) =>
      id === undefined
        ? { avisos: [], total: 0 }
        : {
            avisos: d.avisos.filter((a) => a.id !== id),
            total: Math.max(0, d.total - 1),
          },
    );
    if (nuevo && (id === undefined || nuevo.id === id)) setNuevo(null);
    iniciar(async () => {
      const r = await marcarVistoAccion(id);
      if (r) setDatos(r);
    });
  };

  const total = datos.total;
  return (
    <div ref={raiz} data-campana className="relative">
      <button
        type="button"
        onClick={() => setAbierta((a) => !a)}
        aria-expanded={abierta}
        aria-label={
          total > 0
            ? `Avisos: ${total} sin ver`
            : "Avisos: no hay nada pendiente"
        }
        title="Avisos"
        className={`relative grid size-11 place-items-center rounded-full transition-[translate,box-shadow,background-color] active:translate-y-px ${oscura ? "bg-white/10 text-leche hover:bg-white/20" : "bg-chocolate text-crema shadow-[0_2px_6px_rgb(61_28_12/0.25)] hover:bg-chocolate-700"}`}
      >
        <span
          key={nuevo?.id ?? 0}
          className={nuevo ? "animate-[campana_0.9s_ease-in-out]" : ""}
        >
          <IconoCampana />
        </span>
        {total > 0 && (
          <span
            className={`absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-fucsia-700 px-1 text-xs font-bold text-white ring-2 ${oscura ? "ring-cacao" : "ring-crema"}`}
          >
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>

      {abierta && (
        <section
          aria-label="Avisos"
          className="fixed inset-x-3 top-[4.75rem] z-30 max-h-[75dvh] overflow-y-auto rounded-3xl lg:max-h-none lg:overflow-visible bg-papel text-chocolate shadow-[0_0_0_1px_rgb(61_28_12/0.1),0_24px_48px_-16px_rgb(61_28_12/0.35)] animate-[aparecer_0.2s_var(--ease-suave)] lg:absolute lg:inset-x-auto lg:top-full lg:right-0 lg:mt-2 lg:w-96"
        >
          <header className="flex items-center justify-between gap-3 border-b border-chocolate/10 px-5 py-4">
            <h2 className="font-titulo text-xl">Avisos</h2>
            {datos.avisos.filter((a) => a.tipo !== "descuadre").length > 1 && (
              <button
                type="button"
                onClick={() => marcar()}
                className="text-sm font-semibold text-chocolate-600 underline-offset-4 hover:underline"
              >
                Marcar todo como visto
              </button>
            )}
          </header>
          {datos.avisos.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-chocolate-600">
              Todo en orden.
              <br />
              Aquí te avisamos si una caja cierra sin cuadrar o si desde la caja
              piden reponer algo.
            </p>
          ) : (
            <ul className="divide-y divide-chocolate/10">
              {datos.avisos.map((a) => (
                <li key={a.id} className="flex gap-3 px-5 py-4">
                  <Marca aviso={a} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{a.titulo}</p>
                    {a.detalle && (
                      <p className="mt-0.5 text-sm text-chocolate-600">
                        {a.detalle}
                      </p>
                    )}
                    {a.faltan.length > 0 && (
                      <p className="mt-1 text-sm text-chocolate-600">
                        Falta:{" "}
                        {a.faltan.map((f, i) => (
                          <span key={f.id}>
                            {i > 0 && ", "}
                            <Link
                              href={`/panel/inventario/${f.id}`}
                              onClick={() => setAbierta(false)}
                              className="font-semibold text-fucsia-700 underline decoration-fucsia-700/40 underline-offset-2 hover:decoration-fucsia-700"
                            >
                              {f.nombre}
                            </Link>
                          </span>
                        ))}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-chocolate-600 first-letter:uppercase">
                      {hace(a.creadoEn)}
                    </p>
                    <div className="mt-3 flex gap-2">
                      {a.enlace && (
                        <Link
                          href={
                            // Reposición: directo al inventario (al ingrediente
                            // que falta, si es uno solo) para registrar el ingreso.
                            a.tipo === "reposicion"
                              ? a.faltan.length === 1
                                ? `/panel/inventario/${a.faltan[0]?.id}`
                                : "/panel/inventario/materia-prima"
                              : a.enlace
                          }
                          onClick={() => {
                            setAbierta(false);
                            // Un descuadre queda hasta revisarlo y una
                            // reposición hasta marcarla «Listo».
                            if (
                              a.tipo !== "descuadre" &&
                              a.tipo !== "reposicion"
                            )
                              marcar(a.id);
                          }}
                          className="rounded-full bg-chocolate px-4 py-2 text-sm font-semibold text-crema"
                        >
                          {a.tipo === "descuadre"
                            ? "Revisar"
                            : a.tipo === "reposicion"
                              ? "Ver en bodega"
                              : "Ver"}
                        </Link>
                      )}
                      {a.tipo !== "descuadre" && (
                        <button
                          type="button"
                          onClick={() => marcar(a.id)}
                          className="rounded-full border border-chocolate/20 px-4 py-2 text-sm font-semibold hover:border-chocolate"
                        >
                          Listo
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <AvisosTelefono />
        </section>
      )}

      {nuevo && !abierta && (
        <output className="fixed right-4 bottom-4 left-4 z-40 flex items-center gap-3 rounded-2xl bg-cacao p-4 text-leche shadow-[0_24px_48px_-16px_rgb(0_0_0/0.5)] animate-[aparecer_0.25s_var(--ease-suave)] sm:left-auto sm:w-96">
          <IconoCampana className="size-6 shrink-0 text-amarillo" />
          <p className="min-w-0 flex-1 text-sm">
            <span className="block font-semibold">{nuevo.titulo}</span>
            <span className="text-leche/70">{nuevo.detalle}</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setNuevo(null);
              setAbierta(true);
            }}
            className="shrink-0 rounded-full bg-leche px-3 py-1.5 text-sm font-semibold text-cacao"
          >
            Ver
          </button>
        </output>
      )}
    </div>
  );
}
