"use client";

import { useActionState, useState } from "react";
import { BurbujaAyuda } from "@/components/ui/burbuja-ayuda";
import { Aviso } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { cuadreDe, DENOMINACIONES, type Denominacion } from "@/lib/cajas";
import { formatearDolares } from "@/lib/dinero";
import { cerrarCajaAccion } from "../../caja/turno-acciones";

type Forma = Denominacion["forma"];
const TITULO: Record<Forma, string> = {
  billete: "Billetes",
  moneda: "Monedas",
};

const piezasTexto = (n: number, forma: Forma) =>
  n === 0
    ? "Ninguno todavía"
    : `${n} ${forma === "billete" ? (n === 1 ? "billete" : "billetes") : n === 1 ? "moneda" : "monedas"}`;

/**
 * Cierre en dos pasos.
 * 1. Contar: billete por billete, sin ver cuánto debería haber (así se
 *    cuenta de verdad). El total contado se ve siempre: abajo en el
 *    celular y al lado en el computador.
 * 2. Revisar y cerrar: el conteo queda fijo y se ve el cuadre. Para
 *    cambiarlo hay que volver a contar.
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
  const piezas = (forma: Forma) =>
    DENOMINACIONES.filter((d) => d.forma === forma).reduce(
      (s, d) => s + (cantidades[d.clave] ?? 0),
      0,
    );
  const diferencia = contado - esperadoCentavos;
  const cuadre = cuadreDe(diferencia);
  const poner = (clave: string, n: number) =>
    setCantidades((c) => ({ ...c, [clave]: Math.max(0, Math.min(9999, n)) }));
  const contadas = DENOMINACIONES.filter((d) => (cantidades[d.clave] ?? 0) > 0);

  return (
    <form action={enviar}>
      <Pasos revisando={revisando} />

      {/* En la revisión, lo contado viaja oculto con el formulario. */}
      {revisando &&
        DENOMINACIONES.map((d) => (
          <input
            key={d.clave}
            type="hidden"
            name={`d-${d.clave}`}
            value={cantidades[d.clave] ?? 0}
          />
        ))}

      {!revisando ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-labelledby="titulo-conteo" className="space-y-7">
            <h2 id="titulo-conteo" className="sr-only">
              Conteo del efectivo
            </h2>
            {(["billete", "moneda"] as const).map((forma) => (
              <fieldset key={forma}>
                <legend className="mb-2 flex w-full items-baseline justify-between text-sm">
                  <span className="font-semibold">{TITULO[forma]}</span>
                  <span className="text-chocolate-600 tabular-nums">
                    {piezasTexto(piezas(forma), forma)}
                  </span>
                </legend>
                <ul className="grid divide-y divide-chocolate/8 overflow-hidden rounded-2xl bg-papel shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
                  {DENOMINACIONES.filter((d) => d.forma === forma).map((d) => (
                    <FilaDenominacion
                      key={d.clave}
                      d={d}
                      n={cantidades[d.clave] ?? 0}
                      alCambiar={(n) => poner(d.clave, n)}
                    />
                  ))}
                </ul>
              </fieldset>
            ))}
          </section>

          <aside
            aria-label="Cuadre"
            className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-chocolate/10 bg-crema/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 lg:top-6 lg:bottom-auto lg:mx-0 lg:mt-7 lg:self-start lg:rounded-3xl lg:border-0 lg:bg-papel lg:p-6 lg:shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
          >
            <div className="flex items-center gap-4 lg:block">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-chocolate-600">Contaste</p>
                <p className="font-titulo text-3xl tabular-nums lg:mt-1 lg:text-5xl">
                  {formatearDolares(contado)}
                </p>
              </div>
              <p className="hidden text-sm text-chocolate-600 lg:mt-3 lg:block">
                Cuenta todo lo que hay en el cajón, también el fondo con el que
                abriste. Todavía no te mostramos cuánto debería haber: así el
                conteo es honesto.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRevisando(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="h-12 shrink-0 rounded-full bg-chocolate px-5 font-semibold text-crema transition-transform active:scale-[0.98] lg:mt-5 lg:w-full"
              >
                Ya conté: ver el cuadre
              </button>
            </div>
            {contado > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("¿Borrar todo lo contado y empezar de nuevo?"))
                    setCantidades({});
                }}
                className="mt-3 hidden w-full text-sm font-semibold text-chocolate-600 hover:text-chocolate lg:block"
              >
                Empezar de nuevo
              </button>
            )}
          </aside>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-5 animate-[aparecer_0.3s_var(--ease-suave)]">
          <section
            aria-label="Cuadre"
            className="ticket ticket-sombra space-y-5 bg-papel p-5 sm:p-8"
          >
            <output
              className={`block rounded-2xl px-5 py-4 text-center ${
                cuadre === "cuadra"
                  ? "bg-verde/10 text-verde"
                  : "bg-fucsia-50 text-fucsia-700"
              }`}
            >
              <span className="block font-titulo text-3xl">
                {cuadre === "cuadra"
                  ? "Cuadra exacto"
                  : `${cuadre === "sobra" ? "Sobran" : "Faltan"} ${formatearDolares(Math.abs(diferencia))}`}
              </span>
              <span className="mt-1 block text-sm">
                {cuadre === "cuadra"
                  ? "Lo que contaste es lo que debería haber."
                  : `Hay ${cuadre === "sobra" ? "más" : "menos"} efectivo del que debería. Si no te equivocaste al contar, cuéntanos qué pasó.`}
              </span>
            </output>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-crema px-3 py-3">
                <p className="text-sm text-chocolate-600">Contaste</p>
                <p className="font-titulo text-2xl tabular-nums">
                  {formatearDolares(contado)}
                </p>
              </div>
              <div className="rounded-2xl bg-crema px-3 py-3">
                <p className="flex items-center justify-center gap-1.5 text-sm text-chocolate-600">
                  Debería haber
                  <BurbujaAyuda titulo="De dónde sale">
                    <p>
                      El fondo con el que abriste, más lo cobrado en efectivo,
                      más lo que entró, menos lo que salió del cajón.
                    </p>
                    <p>
                      Tarjeta y transferencia no cuentan: no están en el cajón.
                    </p>
                  </BurbujaAyuda>
                </p>
                <p className="font-titulo text-2xl tabular-nums">
                  {formatearDolares(esperadoCentavos)}
                </p>
              </div>
            </div>

            <details className="group rounded-2xl border border-chocolate/10 px-4 py-3 text-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                Ver el detalle
                <span
                  aria-hidden="true"
                  className="text-chocolate-600 transition-transform group-open:rotate-180"
                >
                  ▾
                </span>
              </summary>
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 font-semibold">Debería haber</p>
                  <dl className="space-y-1.5">
                    <Fila t="Fondo inicial" v={fondoCentavos} />
                    <Fila t="Ventas en efectivo" v={efectivoCentavos} />
                    <Fila t="Entradas" v={entradasCentavos} />
                    <Fila t="Salidas" v={-salidasCentavos} />
                  </dl>
                </div>
                <div>
                  <p className="mb-1.5 font-semibold">Contaste</p>
                  {contadas.length === 0 ? (
                    <p className="text-chocolate-600">Nada.</p>
                  ) : (
                    <dl className="space-y-1.5">
                      {contadas.map((d) => (
                        <Fila
                          key={d.clave}
                          t={`${cantidades[d.clave]} × ${d.forma} de ${d.nombre}`}
                          v={(cantidades[d.clave] ?? 0) * d.valorCentavos}
                        />
                      ))}
                    </dl>
                  )}
                </div>
              </div>
            </details>

            {cuadre !== "cuadra" && (
              <div className="space-y-1.5">
                <label htmlFor="nota" className="block font-semibold">
                  ¿Qué pasó?
                </label>
                <p className="text-sm text-chocolate-600">
                  Es obligatorio cuando no cuadra. Administración lo revisa.
                </p>
                <textarea
                  id="nota"
                  name="nota"
                  rows={3}
                  required
                  defaultValue={estado.valores?.nota}
                  placeholder="Volví a contar y sigue igual; se dio mal un vuelto…"
                  className="w-full rounded-xl border border-chocolate/20 bg-crema px-4 py-3 outline-none focus:border-fucsia-700"
                />
              </div>
            )}

            <div className="space-y-1.5 border-t border-dashed border-chocolate/20 pt-4 text-sm">
              <p className="font-semibold">No va en el cajón</p>
              <p className="flex justify-between gap-4 text-chocolate-600">
                <span>
                  Tarjeta ({tarjeta.ventas}) · compáralo con el datáfono
                </span>
                <span className="tabular-nums">
                  {formatearDolares(tarjeta.centavos)}
                </span>
              </p>
              <p className="flex justify-between gap-4 text-chocolate-600">
                <span>
                  Transferencia ({transferencia.ventas}) · revisa la cuenta
                </span>
                <span className="tabular-nums">
                  {formatearDolares(transferencia.centavos)}
                </span>
              </p>
            </div>
          </section>

          <Aviso estado={estado} />
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setRevisando(false)}
              className="h-14 rounded-full border border-chocolate/20 px-6 font-semibold transition-colors hover:border-chocolate sm:flex-1"
            >
              Volver a contar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="h-14 rounded-full bg-fucsia-700 px-6 text-lg font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60 sm:flex-[2]"
            >
              {enviando ? "Cerrando…" : `Cerrar ${caja}`}
            </button>
          </div>
          <p className="text-center text-sm text-chocolate-600">
            Al cerrar, {caja} queda libre y ya no se puede cobrar en ella.
          </p>
        </div>
      )}
    </form>
  );
}

/** Los dos pasos, para saber dónde se está. */
function Pasos({ revisando }: { revisando: boolean }) {
  const pasos = ["Contar el efectivo", "Revisar y cerrar"];
  return (
    <ol className="mb-6 flex gap-2 text-sm">
      {pasos.map((p, i) => {
        const actual = revisando ? i === 1 : i === 0;
        const hecho = revisando && i === 0;
        return (
          <li
            key={p}
            aria-current={actual ? "step" : undefined}
            className={`flex flex-1 items-center gap-1.5 border-t-[3px] pt-2 font-semibold sm:max-w-56 ${
              actual
                ? "border-chocolate text-chocolate"
                : hecho
                  ? "border-verde text-verde"
                  : "border-chocolate/15 text-chocolate-600"
            }`}
          >
            <span className="tabular-nums">{i + 1}.</span>
            {p}
          </li>
        );
      })}
    </ol>
  );
}

function FilaDenominacion({
  d,
  n,
  alCambiar,
}: {
  d: Denominacion;
  n: number;
  alCambiar: (n: number) => void;
}) {
  const etiqueta = `${TITULO[d.forma]} de ${d.nombre}`;
  return (
    <li
      className={`flex items-center gap-3 px-3 py-2 transition-colors sm:px-4 ${n > 0 ? "bg-crema-200/50" : ""}`}
    >
      <span
        aria-hidden
        className={`grid h-10 shrink-0 place-items-center text-sm font-semibold tabular-nums ${
          d.forma === "billete"
            ? "w-16 rounded-md border border-verde/25 bg-verde/10 text-verde"
            : "w-10 rounded-full border border-chocolate/15 bg-crema-300 text-chocolate"
        }`}
      >
        {d.nombre}
      </span>
      <span className="min-w-0 flex-1 text-sm text-chocolate-600 tabular-nums">
        {n > 0 ? formatearDolares(n * d.valorCentavos) : ""}
      </span>
      <span className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => alCambiar(n - 1)}
          disabled={n === 0}
          aria-label={`Uno menos: ${etiqueta}`}
          className="grid size-11 place-items-center rounded-full text-xl transition-colors hover:bg-crema-300/60 disabled:opacity-30"
        >
          −
        </button>
        <input
          name={`d-${d.clave}`}
          aria-label={etiqueta}
          inputMode="numeric"
          value={n === 0 ? "" : n}
          placeholder="0"
          onChange={(e) => alCambiar(Number(e.target.value.replace(/\D/g, "")))}
          onFocus={(e) => e.target.select()}
          className="h-11 w-14 rounded-xl border border-chocolate/15 bg-crema text-center text-lg font-semibold tabular-nums outline-none focus:border-fucsia-700"
        />
        <button
          type="button"
          onClick={() => alCambiar(n + 1)}
          aria-label={`Uno más: ${etiqueta}`}
          className="grid size-11 place-items-center rounded-full bg-chocolate/5 text-xl transition-colors hover:bg-crema-300/80"
        >
          +
        </button>
      </span>
    </li>
  );
}

function Fila({ t, v }: { t: string; v: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-chocolate-600">{t}</dt>
      <dd className="tabular-nums">
        {v < 0 ? "−" : ""}
        {formatearDolares(Math.abs(v))}
      </dd>
    </div>
  );
}
