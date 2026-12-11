"use client";

import { useActionState, useEffect, useState } from "react";
import { Aviso, Campo } from "@/components/ui/formulario";
import type { CajeroEnCaja } from "@/datos/cajas";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { intercambiarAccion } from "../turno-acciones";
import { horaCorta } from "./elegir-caja";

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Ficha de un cajero: quién es, en qué caja está y lo que lleva vendido. */
function FichaCajero({ c, etiqueta }: { c: CajeroEnCaja; etiqueta: string }) {
  return (
    <div className="flex-1 rounded-2xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
      <p className="text-xs font-semibold tracking-wide text-chocolate-600 uppercase">
        {etiqueta}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-fucsia-700 text-sm font-bold text-white"
        >
          {iniciales(c.nombre)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{c.nombre}</span>
          <span className="block text-sm text-chocolate-600">
            {c.caja} · desde {horaCorta.format(c.desde)}
          </span>
        </span>
      </div>
      <p className="mt-3 text-sm">
        {c.ventas === 1 ? "1 venta" : `${c.ventas} ventas`} ·{" "}
        <span className="tabular-nums">
          {formatearDolares(c.totalCentavos)}
        </span>
      </p>
    </div>
  );
}

/**
 * Intercambio de caja entre dos cajeros: cada uno pasa a la caja del
 * otro. Lo normal es que el efectivo se quede en su cajón; si alguno se
 * lleva dinero, se anota y la caja de destino lo espera al cerrar.
 */
export function Intercambio({
  yo,
  otros,
  alTerminar,
}: {
  yo: CajeroEnCaja | null;
  otros: CajeroEnCaja[];
  alTerminar: () => void;
}) {
  const [elegido, setElegido] = useState(otros[0]?.usuarioId ?? "");
  const otro = otros.find((o) => o.usuarioId === elegido);
  const [estado, enviar, enviando] = useActionState(
    intercambiarAccion.bind(null, elegido),
    ESTADO_INICIAL,
  );
  useEffect(() => {
    if (estado.ok) alTerminar();
  }, [estado, alTerminar]);

  if (!yo) return null;
  if (otros.length === 0) {
    return (
      <p className="rounded-2xl bg-papel p-5 text-chocolate-600">
        No hay otro cajero en otra caja abierta. Cuando la otra persona entre a
        su caja, aparecerá aquí.
      </p>
    );
  }
  const nombreCorto = (n: string) => n.split(/\s+/)[0];

  return (
    <form action={enviar} className="space-y-5">
      {otros.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            ¿Con quién te cambias?
          </legend>
          <div className="flex flex-wrap gap-2">
            {otros.map((o) => (
              <label
                key={o.usuarioId}
                className="cursor-pointer rounded-full border border-chocolate/20 px-4 py-2 text-sm font-semibold has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-crema has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="con"
                  value={o.usuarioId}
                  checked={elegido === o.usuarioId}
                  onChange={() => setElegido(o.usuarioId)}
                  className="sr-only"
                />
                {o.nombre} · {o.caja}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {otro && (
        <>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <FichaCajero c={yo} etiqueta="Tú" />
            <span
              aria-hidden="true"
              className="self-center text-2xl text-chocolate-600 max-sm:rotate-90"
            >
              ⇄
            </span>
            <FichaCajero c={otro} etiqueta="Se cambia contigo" />
          </div>
          <p className="rounded-xl bg-crema-300/50 px-4 py-3 text-sm">
            Tú pasas a <strong>{otro.caja}</strong> y {nombreCorto(otro.nombre)}{" "}
            a <strong>{yo.caja}</strong>. Lo que cada uno ya cobró se queda en
            la caja donde lo cobró.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta={`Tú llevas a ${otro.caja}`}
              nombre="llevo"
              sufijo="USD"
              inputMode="decimal"
              placeholder="0,00"
              estado={estado}
            />
            <Campo
              etiqueta={`${nombreCorto(otro.nombre)} lleva a ${yo.caja}`}
              nombre="trae"
              sufijo="USD"
              inputMode="decimal"
              placeholder="0,00"
              estado={estado}
            />
          </div>
          <p className="-mt-2 text-sm text-chocolate-600">
            Déjalo vacío si el efectivo se queda en su cajón (lo recomendable).
            Si alguien se lleva dinero, se anota como traslado y el cierre de
            las dos cajas cuadra.
          </p>
          <Aviso estado={estado} />
          <button
            type="submit"
            disabled={enviando}
            className="h-12 w-full rounded-full bg-fucsia-700 px-6 font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {enviando
              ? "Intercambiando…"
              : `Intercambiar con ${nombreCorto(otro.nombre)}`}
          </button>
        </>
      )}
    </form>
  );
}
