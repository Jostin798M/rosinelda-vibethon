"use client";

import { useActionState, useState, useTransition } from "react";
import { Aviso, Campo } from "@/components/ui/formulario";
import type { CajaConTurno } from "@/datos/cajas";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { abrirCajaAccion, elegirCajaAccion } from "../turno-acciones";

export const horaCorta = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

/**
 * Las cajas del local. Una persona por caja: una libre se abre aquí con
 * el fondo para dar vuelto; una que quedó abierta sin nadie (alguien se
 * fue sin cerrarla) se puede tomar para seguir cobrando o cerrarla.
 */
export function ElegirCaja({
  cajas,
  actualId,
  yoId,
  alElegir,
}: {
  cajas: CajaConTurno[];
  actualId?: number;
  /** Quién mira: si la caja ya es suya (otra pestaña la abrió), entra. */
  yoId?: string;
  alElegir?: () => void;
}) {
  const [abriendo, setAbriendo] = useState<number | null>(null);
  const [ocupado, iniciar] = useTransition();
  const [error, setError] = useState(ESTADO_INICIAL);
  if (cajas.length === 0) {
    return (
      <p className="rounded-3xl bg-papel p-8 text-center text-chocolate-600">
        No hay cajas activas. Pide a administración que agregue una en Ajustes.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <Aviso estado={error} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cajas.map((c) => {
          const esActual = c.id === actualId;
          return (
            <li
              key={c.id}
              className={`flex flex-col rounded-3xl bg-papel p-5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] ${esActual ? "outline-2 outline-fucsia-700" : ""}`}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={`size-3 rounded-full ${c.turno ? "bg-verde" : "bg-chocolate/25"}`}
                />
                <h2 className="font-titulo text-2xl">{c.nombre}</h2>
              </div>
              {c.ocupante && (
                <p className="mt-2 text-sm">
                  <span className="text-chocolate-600">La usa: </span>
                  <span className="font-semibold">{c.ocupante.nombre}</span>
                </p>
              )}
              <p className="mt-1 text-sm text-chocolate-600">
                {c.turno
                  ? `Abierta por ${c.turno.abiertoPor} a las ${horaCorta.format(c.turno.abiertoEn)}, con ${formatearDolares(c.turno.fondoCentavos)} de fondo`
                  : "Cerrada"}
              </p>
              {c.turno && !c.ocupante && (
                <p className="mt-1 text-sm font-semibold text-fucsia-700">
                  Quedó abierta sin nadie. Entra para seguir cobrando o
                  cerrarla.
                </p>
              )}
              <div className="mt-4 flex-1 content-end">
                {esActual ? (
                  <p className="text-sm font-semibold text-fucsia-700">
                    Estás aquí
                  </p>
                ) : c.turno && c.ocupante && c.ocupante.usuarioId !== yoId ? (
                  <p className="text-sm text-chocolate-600">
                    En uso. Solo una persona por caja.
                  </p>
                ) : c.turno ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() =>
                      iniciar(async () => {
                        const r = await elegirCajaAccion(c.id);
                        if (r.ok) alElegir?.();
                        else setError(r);
                      })
                    }
                    className="h-12 w-full rounded-full bg-chocolate px-6 font-semibold text-crema transition-transform active:scale-[0.98] disabled:opacity-60"
                  >
                    Entrar a {c.nombre}
                  </button>
                ) : abriendo === c.id ? (
                  <FormularioApertura
                    caja={c}
                    alCancelar={() => setAbriendo(null)}
                    alAbrir={alElegir}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setAbriendo(c.id)}
                    className="h-12 w-full rounded-full border border-chocolate/20 px-6 font-semibold transition-colors hover:border-chocolate"
                  >
                    Abrir {c.nombre}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FormularioApertura({
  caja,
  alCancelar,
  alAbrir,
}: {
  caja: CajaConTurno;
  alCancelar: () => void;
  alAbrir?: () => void;
}) {
  const [estado, enviar, enviando] = useActionState(
    async (previo: typeof ESTADO_INICIAL, formData: FormData) => {
      const r = await abrirCajaAccion(caja.id, previo, formData);
      if (r.ok) alAbrir?.();
      return r;
    },
    ESTADO_INICIAL,
  );
  return (
    <form action={enviar} className="space-y-3">
      <Campo
        etiqueta="Fondo para dar vuelto"
        nombre="fondo"
        sufijo="USD"
        inputMode="decimal"
        placeholder="20,00"
        ayuda="El efectivo que hay en el cajón al empezar."
        estado={estado}
        autoFocus
      />
      <Aviso estado={estado} />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="h-12 flex-1 rounded-full bg-fucsia-700 px-6 font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {enviando ? "Abriendo…" : `Abrir ${caja.nombre}`}
        </button>
        <button
          type="button"
          onClick={alCancelar}
          className="h-12 rounded-full px-4 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
