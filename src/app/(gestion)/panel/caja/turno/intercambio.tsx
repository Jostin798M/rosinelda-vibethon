"use client";

import { useActionState, useEffect, useState } from "react";
import { Flecha } from "@/components/ui/flecha";
import { Aviso, Campo } from "@/components/ui/formulario";
import { Avatar } from "@/components/usuarios/avatar";
import type { CajeroEnCaja } from "@/datos/cajas";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { intercambiarAccion } from "../turno-acciones";
import { horaCorta } from "./elegir-caja";

/** Ficha de un cajero: quién es, en qué caja está y lo que lleva vendido. */
function FichaCajero({ c, etiqueta }: { c: CajeroEnCaja; etiqueta: string }) {
  return (
    <div className="flex-1 rounded-2xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
      <p className="text-xs font-semibold tracking-wide text-chocolate-600 uppercase">
        {etiqueta}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <Avatar avatar={c.avatar} nombre={c.nombre} />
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

type Modo = "todo" | "puesto";

const claseOpcion =
  "cursor-pointer rounded-xl px-3 py-2.5 text-left text-chocolate-600 transition-colors has-checked:bg-papel has-checked:text-chocolate has-checked:shadow-sm has-focus-visible:outline-2";

/**
 * Pasarse a otra caja. Se elige a dónde (alguien en otra caja, o una caja
 * libre) y cómo:
 * - Con todo (lo normal): el cajón va con cada quien. El turno, con su
 *   fondo, ventas y efectivo, cambia de caja; cada uno cuadra lo suyo.
 * - Solo de puesto: cambian las personas y el dinero se queda; lo que
 *   cobre cada uno desde ahora queda a su nombre en la factura.
 */
export function Intercambio({
  yo,
  otros,
  libres,
  alTerminar,
}: {
  yo: CajeroEnCaja | null;
  otros: CajeroEnCaja[];
  libres: { id: number; nombre: string }[];
  alTerminar: () => void;
}) {
  const destinos = [
    ...otros.map((o) => ({
      clave: `u:${o.usuarioId}`,
      texto: `${o.nombre} · ${o.caja}`,
      otro: o,
      caja: o.caja,
    })),
    ...libres.map((c) => ({
      clave: `c:${c.id}`,
      texto: `${c.nombre} (libre)`,
      otro: null,
      caja: c.nombre,
    })),
  ];
  const [elegido, setElegido] = useState(destinos[0]?.clave ?? "");
  const [modo, setModo] = useState<Modo>("todo");
  const destino = destinos.find((d) => d.clave === elegido);
  const otro = destino?.otro ?? null;
  const [estado, enviar, enviando] = useActionState(
    intercambiarAccion.bind(null, elegido),
    ESTADO_INICIAL,
  );
  useEffect(() => {
    if (estado.ok) alTerminar();
  }, [estado, alTerminar]);

  if (!yo) return null;
  if (destinos.length === 0) {
    return (
      <p className="rounded-2xl bg-papel p-5 text-chocolate-600">
        No hay otra caja a la que pasarte: todas están ocupadas por ti o
        pausadas. Puedes crear otra en Ajustes <Flecha className="mx-0.5" />{" "}
        Cajas.
      </p>
    );
  }
  const nombreCorto = (n: string) => n.split(/\s+/)[0];
  const modoEfectivo: Modo = otro ? modo : "todo";

  return (
    <form action={enviar} className="space-y-5">
      {destinos.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            ¿A dónde pasas?
          </legend>
          <div className="flex flex-wrap gap-2">
            {destinos.map((d) => (
              <label
                key={d.clave}
                className="cursor-pointer rounded-full border border-chocolate/20 px-4 py-2 text-sm font-semibold has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-crema has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="destino"
                  value={d.clave}
                  checked={elegido === d.clave}
                  onChange={() => setElegido(d.clave)}
                  className="sr-only"
                />
                {d.texto}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {destino && (
        <>
          {otro ? (
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              <FichaCajero c={yo} etiqueta="Tú" />
              <Flecha
                direccion="intercambio"
                className="self-center text-2xl text-chocolate-600 max-sm:rotate-90"
              />
              <FichaCajero c={otro} etiqueta="Se cambia contigo" />
            </div>
          ) : (
            <FichaCajero c={yo} etiqueta={`Tú, hacia ${destino.caja}`} />
          )}

          {otro && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">
                ¿Qué pasa con el dinero?
              </legend>
              <div className="grid gap-1 rounded-2xl bg-crema-300/60 p-1 sm:grid-cols-2">
                <label className={claseOpcion}>
                  <input
                    type="radio"
                    name="modo"
                    value="todo"
                    checked={modo === "todo"}
                    onChange={() => setModo("todo")}
                    className="sr-only"
                  />
                  <span className="block text-sm font-semibold">
                    Cada quien con su cajón
                  </span>
                  <span className="block text-xs">
                    Dinero, ventas y movimientos van con cada uno
                  </span>
                </label>
                <label className={claseOpcion}>
                  <input
                    type="radio"
                    name="modo"
                    value="puesto"
                    checked={modo === "puesto"}
                    onChange={() => setModo("puesto")}
                    className="sr-only"
                  />
                  <span className="block text-sm font-semibold">
                    Solo nos cambiamos
                  </span>
                  <span className="block text-xs">
                    El dinero se queda en cada caja
                  </span>
                </label>
              </div>
            </fieldset>
          )}
          {!otro && <input type="hidden" name="modo" value="todo" />}

          {modoEfectivo === "todo" ? (
            <p className="rounded-xl bg-crema-300/50 px-4 py-3 text-sm">
              {otro ? (
                <>
                  Tu cajón (fondo, ventas y efectivo de {yo.caja}) pasa a{" "}
                  <strong>{otro.caja}</strong> contigo, y el de{" "}
                  {nombreCorto(otro.nombre)} pasa a <strong>{yo.caja}</strong>.
                  Cada uno cierra y cuadra lo suyo, como si no se hubieran
                  movido.
                </>
              ) : (
                <>
                  Tu cajón (fondo, ventas y efectivo) pasa de {yo.caja} a{" "}
                  <strong>{destino.caja}</strong> contigo, y {yo.caja} queda
                  libre. Las facturas anteriores siguen diciendo {yo.caja}.
                </>
              )}
            </p>
          ) : (
            otro && (
              <>
                <p className="rounded-xl bg-crema-300/50 px-4 py-3 text-sm">
                  Tú pasas a <strong>{otro.caja}</strong> y{" "}
                  {nombreCorto(otro.nombre)} a <strong>{yo.caja}</strong>. Lo
                  cobrado se queda en la caja donde se cobró, y cada factura
                  dice quién la cobró.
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
                  Déjalo vacío si nadie se lleva efectivo. Si alguien lo hace,
                  se anota como traslado y el cierre de las dos cajas cuadra.
                </p>
              </>
            )
          )}
          <Aviso estado={estado} />
          <button
            type="submit"
            disabled={enviando}
            className="h-12 w-full rounded-full bg-fucsia-700 px-6 font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {enviando
              ? "Cambiando…"
              : otro
                ? `Intercambiar con ${nombreCorto(otro.nombre)}`
                : `Pasarme a ${destino.caja}`}
          </button>
        </>
      )}
    </form>
  );
}
