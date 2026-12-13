"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { OrdenEnPantalla } from "@/datos/preparacion";
import { CANAL_PREPARACION } from "@/lib/canal-preparacion";
import { ENTREGAS } from "@/lib/pedido-web";
import {
  type EstadoOrden,
  estadoDe,
  NOMBRE_ESTADO,
  UMBRAL_CASI,
} from "@/lib/preparacion";
import { devolverAccion, entregadaAccion, listaAccion } from "./acciones";

type Datos = {
  ahora: number;
  pendientes: OrdenEnPantalla[];
  listas: OrdenEnPantalla[];
};

const CADA_CUANTO = 2000;
/** Largo de la barra de tiempo, en veces el estimado. */
const ESCALA = 1.3;
/** Tiempo para el segundo toque: doble clic, doble toque o Enter dos veces. */
const DOBLE = 1600;

const COLOR: Record<Exclude<EstadoOrden, "listo">, string> = {
  "a-tiempo": "bg-verde text-crema",
  "casi-listo": "bg-amarillo text-cacao",
  atrasado: "bg-fucsia-700 text-white",
};
const BORDE: Record<Exclude<EstadoOrden, "listo">, string> = {
  "a-tiempo": "border-verde/40",
  "casi-listo": "border-amarillo",
  atrasado: "border-fucsia-700",
};

/** «15:30» en hora de Ecuador. */
function hora(ms: number) {
  return new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(ms);
}

function reloj(seg: number) {
  const s = Math.max(0, Math.round(seg));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Pantalla de preparación. Las órdenes cambian solas de color según el
 * tiempo estimado; quien prepara solo las marca listas, con dos toques
 * seguidos (así un toque sin querer no saca una orden de la pantalla).
 */
export function Tablero({ inicial }: { inicial: Datos }) {
  const [datos, setDatos] = useState(inicial);
  // Diferencia entre el reloj del servidor y el de este equipo.
  const [desfase, setDesfase] = useState(() => inicial.ahora - Date.now());
  const [ahora, setAhora] = useState(() => Date.now() + desfase);
  const [armada, setArmada] = useState<{ id: number; hasta: number } | null>(
    null,
  );
  const [, iniciar] = useTransition();
  const raiz = useRef<HTMLDivElement>(null);
  const [completa, setCompleta] = useState(false);

  function aplicar(d: Datos) {
    setDatos(d);
    setDesfase(d.ahora - Date.now());
  }

  useEffect(() => {
    const tic = setInterval(() => setAhora(Date.now() + desfase), 1000);
    return () => clearInterval(tic);
  }, [desfase]);

  useEffect(() => {
    let vivo = true;
    let enCurso = false;
    async function pedir() {
      if (enCurso || document.visibilityState !== "visible") return;
      enCurso = true;
      try {
        const r = await fetch("/api/preparacion", { cache: "no-store" });
        if (r.ok && vivo) {
          const d: Datos = await r.json();
          setDatos(d);
          setDesfase(d.ahora - Date.now());
        }
      } catch {
        // Sin conexión: se reintenta en la próxima vuelta.
      } finally {
        enCurso = false;
      }
    }
    const reloj = setInterval(pedir, CADA_CUANTO);
    // Al volver a la pestaña o al recibir el aviso de caja, al instante.
    const alVolver = () => pedir();
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", alVolver);
    const canal =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(CANAL_PREPARACION);
    canal?.addEventListener("message", alVolver);
    return () => {
      vivo = false;
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("focus", alVolver);
      canal?.close();
    };
  }, []);

  useEffect(() => {
    const cambio = () => setCompleta(document.fullscreenElement != null);
    document.addEventListener("fullscreenchange", cambio);
    return () => document.removeEventListener("fullscreenchange", cambio);
  }, []);

  function tocar(id: number) {
    const t = Date.now();
    if (armada?.id === id && t < armada.hasta) {
      setArmada(null);
      // Sale de la pantalla al instante; el servidor confirma después.
      setDatos((d) => {
        const o = d.pendientes.find((p) => p.id === id);
        return {
          ...d,
          pendientes: d.pendientes.filter((p) => p.id !== id),
          listas: o ? [{ ...o, listoEn: t + desfase }, ...d.listas] : d.listas,
        };
      });
      iniciar(() => listaAccion(id).then(aplicar));
    } else {
      setArmada({ id, hasta: t + DOBLE });
    }
  }

  function entregar(id: number) {
    setDatos((d) => ({ ...d, listas: d.listas.filter((o) => o.id !== id) }));
    iniciar(() => entregadaAccion(id).then(aplicar));
  }

  function devolver(id: number) {
    iniciar(() => devolverAccion(id).then(aplicar));
  }

  function pantallaCompleta() {
    if (document.fullscreenElement) document.exitFullscreen();
    else raiz.current?.requestFullscreen().catch(() => {});
  }

  // Las programadas esperan aparte hasta que toca empezarlas.
  const programadas = datos.pendientes
    .filter((o) => o.inicio > ahora)
    .sort((a, b) => a.inicio - b.inicio);
  const ordenes = datos.pendientes
    .filter((o) => o.inicio <= ahora)
    .sort((a, b) => a.inicio - b.inicio)
    .map((o) => ({
      ...o,
      estado: estadoDe(o.inicio, o.estimadoSeg, ahora, null) as Exclude<
        EstadoOrden,
        "listo"
      >,
      pasado: (ahora - o.inicio) / 1000,
    }));
  const cuenta = {
    "a-tiempo": ordenes.filter((o) => o.estado === "a-tiempo").length,
    "casi-listo": ordenes.filter((o) => o.estado === "casi-listo").length,
    atrasado: ordenes.filter((o) => o.estado === "atrasado").length,
  };

  return (
    <div
      ref={raiz}
      className={`${completa ? "overflow-y-auto bg-crema p-6" : ""} min-h-full`}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Preparación</h1>
          <p className="mt-2 max-w-2xl text-chocolate-600">
            Las órdenes en el orden en que llegaron. Cambian de color solas con
            el tiempo; cuando una esté lista, tócala dos veces seguidas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ul className="flex flex-wrap gap-2" aria-label="Resumen">
            {(Object.keys(cuenta) as (keyof typeof cuenta)[]).map((e) => (
              <li
                key={e}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${COLOR[e]}`}
              >
                {NOMBRE_ESTADO[e]} · {cuenta[e]}
              </li>
            ))}
          </ul>
          <a
            href="/llamados"
            target="_blank"
            rel="noopener"
            className="rounded-full border border-chocolate/20 px-4 py-1.5 text-sm font-semibold hover:border-chocolate"
          >
            Pantalla para clientes
          </a>
          <button
            type="button"
            onClick={pantallaCompleta}
            className="rounded-full border border-chocolate/20 px-4 py-1.5 text-sm font-semibold hover:border-chocolate"
          >
            {completa ? "Salir de pantalla completa" : "Pantalla completa"}
          </button>
        </div>
      </div>

      {ordenes.length === 0 ? (
        <p className="rounded-3xl bg-papel p-10 text-center text-chocolate-600">
          No hay nada por preparar. Las órdenes aparecen aquí cuando caja cobra
          una venta o se pide una ronda en una mesa.
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
          {ordenes.map((o) => {
            const lista = armada?.id === o.id;
            // La barra llega a 1,3 veces el estimado: así se ven las dos
            // rayas (casi listo y atrasado) y cuánto se pasó.
            const avance = Math.min(1, o.pasado / (o.estimadoSeg * ESCALA));
            const falta = o.estimadoSeg - o.pasado;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => tocar(o.id)}
                  aria-label={`Orden ${o.numero}, ${o.destino}, ${NOMBRE_ESTADO[o.estado]}. Toca dos veces para marcarla lista.`}
                  className={`flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 bg-papel text-left transition-transform select-none ${BORDE[o.estado]} ${lista ? "scale-[0.98] ring-4 ring-chocolate/30" : ""}`}
                >
                  <span
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${COLOR[o.estado]}`}
                  >
                    <span className="font-titulo text-4xl leading-none tabular-nums">
                      #{o.numero}
                    </span>
                    <span className="text-right text-sm leading-tight font-semibold">
                      {NOMBRE_ESTADO[o.estado]}
                      <span className="block font-normal opacity-90">
                        {o.destino}
                      </span>
                    </span>
                  </span>
                  {(o.entrega || o.programadaPara) && (
                    <span className="mx-4 mt-3 block rounded-xl bg-crema-200 px-3 py-1.5 text-sm font-semibold">
                      {o.entrega ? ENTREGAS[o.entrega] : ""}
                      {o.programadaPara
                        ? ` · para las ${hora(o.programadaPara)}`
                        : ""}
                    </span>
                  )}
                  <span className="flex items-baseline justify-between gap-2 px-4 pt-3 tabular-nums">
                    <span className="font-titulo text-2xl">
                      {reloj(o.pasado)}
                    </span>
                    <span className="text-sm text-chocolate-600">
                      {falta >= 0
                        ? `faltan ${reloj(falta)}`
                        : `${reloj(-falta)} tarde`}
                    </span>
                  </span>
                  <span className="relative mx-4 mt-2 block">
                    <span className="block h-2 overflow-hidden rounded-full bg-chocolate/10">
                      <span
                        className={`block h-full ${COLOR[o.estado]}`}
                        style={{ width: `${avance * 100}%` }}
                      />
                    </span>
                    {/* Dónde cambia de estado: casi listo y atrasado. */}
                    {[
                      [UMBRAL_CASI, "casi listo"],
                      [1, "atrasado"],
                    ].map(([u, nombre]) => (
                      <span
                        key={nombre}
                        title={`Desde aquí: ${nombre} (${reloj(o.estimadoSeg * (u as number))})`}
                        className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-chocolate/70"
                        style={{
                          left: `${((u as number) / ESCALA) * 100}%`,
                        }}
                      />
                    ))}
                  </span>
                  <span className="relative mx-4 mt-1 block h-3.5 text-[0.65rem] font-semibold text-chocolate-600 tabular-nums">
                    {[UMBRAL_CASI, 1].map((u) => (
                      <span
                        key={u}
                        className="absolute top-0 -translate-x-1/2"
                        style={{ left: `${(u / ESCALA) * 100}%` }}
                      >
                        {reloj(o.estimadoSeg * u)}
                      </span>
                    ))}
                  </span>
                  <span className="flex-1 space-y-2 px-4 py-3">
                    {o.platos.map((p, i) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: los platos de una orden no cambian
                        key={i}
                        className="block"
                      >
                        <span className="block font-semibold">
                          {p.cantidad > 1 ? `${p.cantidad} × ` : ""}
                          {p.nombre}
                        </span>
                        {p.partes && (
                          <span className="block text-sm text-chocolate-700">
                            {p.partes.join(", ")}
                          </span>
                        )}
                        {p.sin && p.sin.length > 0 && (
                          <span className="block text-sm font-semibold text-fucsia-texto">
                            Sin {p.sin.join(", ").toLowerCase()}
                          </span>
                        )}
                        {p.nota && (
                          <span className="block text-sm text-chocolate-600 italic">
                            «{p.nota}»
                          </span>
                        )}
                      </span>
                    ))}
                    {o.nota && (
                      <span className="block rounded-xl bg-crema-200 px-3 py-2 text-sm">
                        {o.nota}
                      </span>
                    )}
                  </span>
                  <span
                    className={`border-t border-chocolate/10 px-4 py-2 text-center text-xs font-semibold ${lista ? "bg-chocolate text-crema" : "text-chocolate-600"}`}
                  >
                    {lista
                      ? "Toca otra vez para marcarla lista"
                      : "Dos toques: lista"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {programadas.length > 0 && (
        <section className="mt-8" aria-labelledby="titulo-programadas">
          <h2
            id="titulo-programadas"
            className="mb-3 font-sans text-sm font-semibold text-chocolate-600"
          >
            Programadas · pasan arriba solas cuando toca empezarlas
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
            {programadas.map((o) => (
              <li
                key={o.id}
                className="rounded-2xl border-2 border-dashed border-chocolate/20 bg-papel px-4 py-3"
              >
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-titulo text-2xl tabular-nums">
                    #{o.numero}
                  </span>
                  <span className="text-right text-sm font-semibold">
                    Para las {hora(o.programadaPara ?? o.inicio)}
                    <span className="block font-normal text-chocolate-600">
                      {o.entrega ? ENTREGAS[o.entrega] : o.destino}
                    </span>
                  </span>
                </p>
                <p className="mt-1.5 text-sm text-chocolate-700">
                  {o.platos
                    .map((p) =>
                      p.cantidad > 1 ? `${p.cantidad} × ${p.nombre}` : p.nombre,
                    )
                    .join(", ")}
                </p>
                <p className="mt-1 text-xs text-chocolate-600">
                  Empieza a las {hora(o.inicio)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {datos.listas.length > 0 && (
        <section className="mt-8" aria-labelledby="titulo-listas">
          <h2
            id="titulo-listas"
            className="mb-3 font-sans text-sm font-semibold text-chocolate-600"
          >
            Listas para entregar
          </h2>
          <ul className="flex flex-wrap gap-2">
            {datos.listas.map((o) => (
              <li
                key={o.id}
                className="flex items-center gap-3 rounded-full bg-papel py-1.5 pr-1.5 pl-4 shadow-[0_0_0_1px_rgb(61_28_12/0.1)]"
              >
                <span className="font-titulo text-xl tabular-nums">
                  #{o.numero}
                </span>
                <span className="text-sm text-chocolate-600">
                  {o.entrega ? ENTREGAS[o.entrega] : o.destino}
                </span>
                {o.listoEn != null && ahora - o.listoEn < 15 * 60_000 && (
                  <button
                    type="button"
                    onClick={() => devolver(o.id)}
                    className="rounded-full px-3 py-1 text-xs font-semibold text-chocolate-600 hover:bg-crema-300/60 hover:text-chocolate"
                  >
                    Deshacer
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => entregar(o.id)}
                  className="rounded-full bg-verde px-3 py-1 text-xs font-semibold text-crema"
                >
                  Entregada
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
