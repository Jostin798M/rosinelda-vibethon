"use client";

import { useActionState, useEffect, useState } from "react";
import { BurbujaAyuda } from "@/components/ui/burbuja-ayuda";
import { Flecha } from "@/components/ui/flecha";
import { Aviso } from "@/components/ui/formulario";
import { Avatar } from "@/components/usuarios/avatar";
import type { CajaConTurno } from "@/datos/cajas";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { cambiarmeDeCajaAccion } from "../turno-acciones";

const nombreCorto = (n: string) => n.split(/\s+/)[0];

const claseTarjeta =
  "flex gap-3 rounded-2xl border-2 border-transparent bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] transition-colors";

/** Un círculo marcado o vacío, para que se vea cuál está elegida. */
function Marca() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-chocolate/30 group-has-checked:border-chocolate group-has-checked:bg-chocolate"
    >
      <span className="size-2 rounded-full bg-crema opacity-0 group-has-checked:opacity-100" />
    </span>
  );
}

/**
 * Cambiarse de caja. Hay una sola forma: te llevas tu cajón (el fondo,
 * tus ventas y el efectivo) a la otra caja. Si está libre, la ocupas; si
 * la usa un compañero, se intercambian y cada uno sigue con su cajón.
 */
export function CambiarCaja({
  actual,
  cajas,
  cajon,
  alTerminar,
}: {
  actual: { id: number; nombre: string };
  cajas: CajaConTurno[];
  /** Lo que llevas en tu cajón ahora. */
  cajon: { ventas: number; totalCentavos: number };
  alTerminar: () => void;
}) {
  const destinos = cajas.filter((c) => c.id !== actual.id);
  // Abierta sin nadie: el cajón de alguien que se fue; no se usa.
  const sePuede = (c: CajaConTurno) => !c.turno || c.ocupante !== null;
  const posibles = destinos.filter(sePuede);
  const [cajaId, setCajaId] = useState<number | null>(
    posibles.length === 1 ? posibles[0].id : null,
  );
  const destino = posibles.find((c) => c.id === cajaId) ?? null;
  const con = destino?.ocupante ?? null;

  const [estado, enviar, enviando] = useActionState(
    cambiarmeDeCajaAccion.bind(null, destino?.id ?? 0),
    ESTADO_INICIAL,
  );
  useEffect(() => {
    if (estado.ok) alTerminar();
  }, [estado, alTerminar]);

  if (destinos.length === 0) {
    return (
      <p className="rounded-2xl bg-papel p-5 text-chocolate-600">
        No hay otra caja. Administración puede crear otra en Ajustes{" "}
        <Flecha className="mx-0.5" /> Cajas.
      </p>
    );
  }

  const lleva = `${cajon.ventas === 1 ? "1 venta" : `${cajon.ventas} ventas`}, ${formatearDolares(cajon.totalCentavos)} cobrados`;

  return (
    <form action={enviar} className="space-y-6">
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-lg">
          ¿A qué caja vas?
          <BurbujaAyuda titulo="Cómo funciona el cambio de caja">
            <p>
              Tu cajón va contigo: el fondo con el que abriste, tus ventas y el
              efectivo. Lo que cobraste sigue siendo tuyo al cerrar.
            </p>
            <p>
              Si la caja está libre, la ocupas y la tuya queda libre. Si la usa
              un compañero, se intercambian: esa persona pasa a tu caja con su
              propio cajón.
            </p>
            <p>Solo una persona por caja.</p>
          </BurbujaAyuda>
        </h3>
        <fieldset>
          <legend className="sr-only">Caja de destino</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {destinos.map((c) => {
              const usable = sePuede(c);
              return (
                <label
                  key={c.id}
                  className={`group ${claseTarjeta} ${usable ? "cursor-pointer hover:border-chocolate/20 has-checked:border-chocolate has-focus-visible:outline-2" : "opacity-60"}`}
                >
                  <input
                    type="radio"
                    name="caja-destino"
                    value={c.id}
                    checked={cajaId === c.id}
                    disabled={!usable}
                    onChange={() => setCajaId(c.id)}
                    className="sr-only"
                  />
                  <Marca />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-titulo text-xl">{c.nombre}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${!c.turno ? "bg-crema-300 text-chocolate-600" : c.ocupante ? "bg-verde/15 text-verde" : "bg-fucsia-50 text-fucsia-700"}`}
                      >
                        {!c.turno
                          ? "Libre"
                          : c.ocupante
                            ? "En uso"
                            : "Sin cerrar"}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-2 text-sm text-chocolate-600">
                      {c.ocupante ? (
                        <>
                          <Avatar
                            avatar={c.ocupante.avatar}
                            nombre={c.ocupante.nombre}
                            className="size-7 text-xs"
                          />
                          La usa {nombreCorto(c.ocupante.nombre)}
                        </>
                      ) : c.turno ? (
                        "Quedó abierta sin nadie: primero hay que cerrarla"
                      ) : (
                        "Nadie la está usando"
                      )}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      {destino && (
        <section
          key={destino.id}
          className="animate-[aparecer_0.2s_var(--ease-suave)]"
        >
          <h3 className="mb-3 text-lg">Esto es lo que va a pasar</h3>
          <ul className="space-y-2 rounded-2xl bg-fucsia-50 p-4 text-sm">
            <li>
              Tú pasas a <strong>{destino.nombre}</strong> con tu cajón ({lleva}
              ).
            </li>
            {con ? (
              <li>
                {nombreCorto(con.nombre)} pasa a{" "}
                <strong>{actual.nombre}</strong> con su propio cajón.
              </li>
            ) : (
              <li>
                <strong>{actual.nombre}</strong> queda libre.
              </li>
            )}
            <li>
              Al cerrar, cada uno cuenta su propio dinero. No hay que mover
              efectivo de una caja a otra.
            </li>
          </ul>
          <div className="mt-4">
            <Aviso estado={estado} />
          </div>
          <button
            type="submit"
            disabled={enviando}
            className="mt-2 h-14 w-full rounded-full bg-fucsia-700 px-6 text-lg font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {enviando
              ? "Cambiando…"
              : con
                ? `Cambiarme con ${nombreCorto(con.nombre)}`
                : `Pasarme a ${destino.nombre}`}
          </button>
        </section>
      )}
    </form>
  );
}
