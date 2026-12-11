"use client";

import { useActionState, useState } from "react";
import { Aviso } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { cuadreDe, DENOMINACIONES } from "@/lib/cajas";
import { formatearDolares } from "@/lib/dinero";
import { cerrarCajaAccion } from "../../caja/turno-acciones";

/**
 * Cierre en dos pasos: primero se cuenta (sin ver cuánto debería haber,
 * para contar de verdad) y después se ve el cuadre y se cierra.
 */
export function CerrarCaja({
  turnoId,
  caja,
  fondoCentavos,
  efectivoCentavos,
  entradasCentavos,
  salidasCentavos,
  esperadoCentavos,
  tarjeta,
  transferencia,
}: {
  turnoId: number;
  caja: string;
  fondoCentavos: number;
  efectivoCentavos: number;
  entradasCentavos: number;
  salidasCentavos: number;
  esperadoCentavos: number;
  tarjeta: { centavos: number; ventas: number };
  transferencia: { centavos: number; ventas: number };
}) {
  const [estado, enviar, enviando] = useActionState(
    cerrarCajaAccion.bind(null, turnoId),
    ESTADO_INICIAL,
  );
  const [cantidades, setCantidades] = useState<Record<string, number>>(() => {
    const inicial: Record<string, number> = {};
    for (const d of DENOMINACIONES)
      inicial[d.clave] = Number(estado.valores?.[`d-${d.clave}`] ?? 0) || 0;
    return inicial;
  });
  const [revisando, setRevisando] = useState(false);
  const contado = DENOMINACIONES.reduce(
    (s, d) => s + (cantidades[d.clave] ?? 0) * d.valorCentavos,
    0,
  );
  const diferencia = contado - esperadoCentavos;
  const cuadre = cuadreDe(diferencia);
  const poner = (clave: string, n: number) =>
    setCantidades((c) => ({ ...c, [clave]: Math.max(0, Math.min(9999, n)) }));

  return (
    <form
      action={enviar}
      className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <section aria-labelledby="titulo-conteo" className="space-y-6">
        <h2 id="titulo-conteo" className="sr-only">
          Conteo del efectivo
        </h2>
        {(["billete", "moneda"] as const).map((forma) => (
          <fieldset key={forma}>
            <legend className="mb-3 text-xs font-semibold tracking-wide text-chocolate-600 uppercase">
              {forma === "billete" ? "Billetes" : "Monedas"}
            </legend>
            <ul className="grid gap-2 sm:grid-cols-2">
              {DENOMINACIONES.filter((d) => d.forma === forma).map((d) => {
                const n = cantidades[d.clave] ?? 0;
                const etiqueta = `${forma === "billete" ? "Billetes" : "Monedas"} de ${d.nombre}`;
                return (
                  <li
                    key={d.clave}
                    className="flex min-w-0 items-center gap-3 rounded-2xl bg-papel p-2 pl-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
                  >
                    <span
                      aria-hidden
                      className={`grid h-9 shrink-0 place-items-center font-semibold tabular-nums ${
                        forma === "billete"
                          ? "w-14 rounded-md bg-verde/15 text-verde"
                          : "w-9 rounded-full bg-crema-300 text-chocolate"
                      } text-sm`}
                    >
                      {d.nombre}
                    </span>
                    <span className="flex flex-1 items-center justify-end min-[22rem]:gap-1">
                      <button
                        type="button"
                        onClick={() => poner(d.clave, n - 1)}
                        aria-label={`Uno menos: ${etiqueta}`}
                        className="grid size-10 place-items-center rounded-full text-lg hover:bg-crema-300/60"
                      >
                        −
                      </button>
                      <input
                        name={`d-${d.clave}`}
                        aria-label={etiqueta}
                        inputMode="numeric"
                        value={n === 0 ? "" : n}
                        placeholder="0"
                        onChange={(e) =>
                          poner(
                            d.clave,
                            Number(e.target.value.replace(/\D/g, "")),
                          )
                        }
                        onFocus={(e) => e.target.select()}
                        className="h-10 w-12 rounded-xl border min-[22rem]:w-16 border-chocolate/15 bg-crema text-center font-semibold tabular-nums outline-none focus:border-fucsia-700"
                      />
                      <button
                        type="button"
                        onClick={() => poner(d.clave, n + 1)}
                        aria-label={`Uno más: ${etiqueta}`}
                        className="grid size-10 place-items-center rounded-full text-lg hover:bg-crema-300/60"
                      >
                        +
                      </button>
                    </span>
                    <span className="w-20 min-w-0 shrink text-right text-sm text-chocolate-600 tabular-nums">
                      {n > 0 ? formatearDolares(n * d.valorCentavos) : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </section>

      <aside
        aria-label="Cuadre"
        className="ticket space-y-5 self-start rounded-3xl bg-papel p-6 lg:sticky lg:top-6"
      >
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">Contaste</span>
          <span className="font-titulo text-4xl tabular-nums">
            {formatearDolares(contado)}
          </span>
        </div>

        {!revisando ? (
          <button
            type="button"
            onClick={() => setRevisando(true)}
            className="h-12 w-full rounded-full bg-chocolate px-6 font-semibold text-crema transition-transform active:scale-[0.98]"
          >
            Ya conté: ver el cuadre
          </button>
        ) : (
          <div className="space-y-5 animate-[aparecer_0.3s_var(--ease-suave)]">
            <dl className="space-y-1.5 border-t border-dashed border-chocolate/20 pt-4 text-sm">
              {[
                ["Fondo inicial", fondoCentavos],
                ["Ventas en efectivo", efectivoCentavos],
                ["Entradas", entradasCentavos],
                ["Salidas", -salidasCentavos],
              ].map(([t, v]) => (
                <div key={t} className="flex justify-between">
                  <dt className="text-chocolate-600">{t}</dt>
                  <dd className="tabular-nums">
                    {Number(v) < 0 ? "−" : ""}
                    {formatearDolares(Math.abs(Number(v)))}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-chocolate/10 pt-1.5 font-semibold">
                <dt>Debería haber</dt>
                <dd className="tabular-nums">
                  {formatearDolares(esperadoCentavos)}
                </dd>
              </div>
            </dl>
            <output
              className={`block rounded-2xl px-4 py-3 text-center font-semibold ${
                cuadre === "cuadra"
                  ? "bg-verde/10 text-verde"
                  : "bg-fucsia-50 text-fucsia-700"
              }`}
            >
              {cuadre === "cuadra"
                ? "Cuadra exacto"
                : `${cuadre === "sobra" ? "Sobran" : "Faltan"} ${formatearDolares(Math.abs(diferencia))}`}
            </output>
            {cuadre !== "cuadra" && (
              <div className="space-y-1.5">
                <label htmlFor="nota" className="block text-sm font-semibold">
                  ¿Qué pasó?
                </label>
                <textarea
                  id="nota"
                  name="nota"
                  rows={3}
                  required
                  defaultValue={estado.valores?.nota}
                  placeholder="Vuelvo a contar y sigue igual; se dio mal un vuelto…"
                  className="w-full rounded-xl border border-chocolate/20 bg-crema px-4 py-3 outline-none focus:border-fucsia-700"
                />
              </div>
            )}
            <div className="space-y-1 rounded-2xl bg-crema px-4 py-3 text-sm">
              <p className="font-semibold">No va en el cajón</p>
              <p className="flex justify-between text-chocolate-600">
                <span>
                  Tarjeta ({tarjeta.ventas}) · compáralo con el datáfono
                </span>
                <span className="tabular-nums">
                  {formatearDolares(tarjeta.centavos)}
                </span>
              </p>
              <p className="flex justify-between text-chocolate-600">
                <span>Transferencia ({transferencia.ventas})</span>
                <span className="tabular-nums">
                  {formatearDolares(transferencia.centavos)}
                </span>
              </p>
            </div>
            <Aviso estado={estado} />
            <button
              type="submit"
              disabled={enviando}
              className="h-12 w-full rounded-full bg-fucsia-700 px-6 font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {enviando ? "Cerrando…" : `Cerrar ${caja}`}
            </button>
          </div>
        )}
      </aside>
    </form>
  );
}
