"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Aviso, Campo } from "@/components/ui/formulario";
import { Selector } from "@/components/ui/selector";
import type { CajaConTurno, CajeroEnCaja, ResumenTurno } from "@/datos/cajas";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { movimientoAccion } from "../turno-acciones";
import { ElegirCaja, horaCorta } from "./elegir-caja";
import { Intercambio } from "./intercambio";

const claseBoton =
  "h-10 rounded-full border border-chocolate/20 px-3 text-sm font-semibold transition-colors hover:border-chocolate sm:px-4";

/** En qué caja se está cobrando, y lo que se hace con ella. */
export function BarraCaja({
  caja,
  turno,
  cajas,
  companeros,
}: {
  caja: { id: number; nombre: string };
  turno: {
    abiertoPor: string;
    abiertoEn: Date;
    ventas: number;
    movimientos: ResumenTurno["movimientos"];
  };
  cajas: CajaConTurno[];
  companeros: { yo: CajeroEnCaja | null; otros: CajeroEnCaja[] } | null;
}) {
  const cambiar = useRef<HTMLDialogElement>(null);
  const intercambio = useRef<HTMLDialogElement>(null);
  // Se vuelve a montar al abrir, para empezar limpio cada vez.
  const [vezIntercambio, setVezIntercambio] = useState(0);
  const efectivo = useRef<HTMLDialogElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-1 flex items-center gap-2.5 rounded-full bg-papel py-1.5 pr-4 pl-3 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
        <span aria-hidden className="size-2.5 rounded-full bg-verde" />
        <span className="leading-tight">
          <span className="block font-semibold">
            <span className="sr-only">Estás en </span>
            {caja.nombre}
          </span>
          <span className="block text-xs text-chocolate-600 max-sm:hidden">
            Abierta {horaCorta.format(turno.abiertoEn)} ·{" "}
            {turno.ventas === 1 ? "1 venta" : `${turno.ventas} ventas`}
          </span>
        </span>
      </p>
      <button
        type="button"
        onClick={() => cambiar.current?.showModal()}
        aria-label="Cambiar de caja"
        className={claseBoton}
      >
        Cambiar<span className="max-sm:hidden"> de caja</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setVezIntercambio((v) => v + 1);
          intercambio.current?.showModal();
        }}
        className={claseBoton}
      >
        Intercambiar
      </button>
      <button
        type="button"
        onClick={() => efectivo.current?.showModal()}
        className={claseBoton}
      >
        Efectivo
      </button>
      <Link
        href="/panel/cierres/cerrar"
        aria-label="Cerrar caja"
        className="grid h-10 place-items-center rounded-full bg-chocolate px-3 text-sm font-semibold text-crema sm:px-4"
      >
        Cerrar<span className="max-sm:hidden"> caja</span>
      </Link>

      <Dialogo
        ref={cambiar}
        titulo="¿A qué caja te pasas?"
        ayuda="Si te cambias con otro cajero, usa «Intercambiar». Si llevas efectivo, regístralo en «Efectivo», opción «Llevar a otra caja»."
      >
        <ElegirCaja
          cajas={cajas}
          actualId={caja.id}
          alElegir={() => cambiar.current?.close()}
        />
      </Dialogo>
      <Dialogo
        ref={intercambio}
        titulo="Intercambiar de caja"
        ayuda="Pasas a otra caja: con tu cajón (dinero y ventas) o solo tú."
      >
        {vezIntercambio > 0 && (
          <Intercambio
            key={vezIntercambio}
            yo={companeros?.yo ?? null}
            otros={companeros?.otros ?? []}
            libres={cajas
              .filter((c) => !c.turno && c.id !== caja.id)
              .map((c) => ({ id: c.id, nombre: c.nombre }))}
            alTerminar={() => intercambio.current?.close()}
          />
        )}
      </Dialogo>
      <Dialogo
        ref={efectivo}
        titulo={`Efectivo de ${caja.nombre}`}
        ayuda="Lo que entra o sale del cajón sin ser una venta."
        estrecho
      >
        <MovimientosDeEfectivo
          cajaId={caja.id}
          cajas={cajas}
          movimientos={turno.movimientos}
        />
      </Dialogo>
    </div>
  );
}

function Dialogo({
  ref,
  titulo,
  ayuda,
  estrecho,
  children,
}: {
  ref: React.RefObject<HTMLDialogElement | null>;
  titulo: string;
  ayuda: string;
  estrecho?: boolean;
  children: React.ReactNode;
}) {
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      className={`m-auto max-h-[92dvh] ${estrecho ? "w-[min(100%-1.5rem,32rem)]" : "w-[min(100%-1.5rem,60rem)]"} overflow-y-auto rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-chocolate/50 open:animate-[aparecer_0.2s_var(--ease-suave)]`}
    >
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl">{titulo}</h2>
            <p className="mt-1 text-sm text-chocolate-600">{ayuda}</p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Cerrar
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const TIPOS = [
  { valor: "entrada", titulo: "Entra" },
  { valor: "salida", titulo: "Sale" },
  { valor: "traslado", titulo: "Llevar a otra caja" },
] as const;

function MovimientosDeEfectivo({
  cajaId,
  cajas,
  movimientos,
}: {
  cajaId: number;
  cajas: CajaConTurno[];
  movimientos: ResumenTurno["movimientos"];
}) {
  const [estado, enviar, enviando] = useActionState(
    movimientoAccion,
    ESTADO_INICIAL,
  );
  const [tipo, setTipo] = useState<(typeof TIPOS)[number]["valor"]>("salida");
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);
  const destinos = cajas.filter((c) => c.id !== cajaId && c.turno);

  return (
    <div className="space-y-6">
      <form ref={formulario} action={enviar} className="space-y-4">
        <fieldset>
          <legend className="sr-only">Qué pasa con el efectivo</legend>
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-crema-300/60 p-1">
            {TIPOS.map((t) => (
              <label
                key={t.valor}
                className="cursor-pointer rounded-xl px-2 py-2.5 text-center text-sm font-semibold text-chocolate-600 transition-colors has-checked:bg-papel has-checked:text-chocolate has-checked:shadow-sm has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t.valor}
                  checked={tipo === t.valor}
                  onChange={() => setTipo(t.valor)}
                  className="sr-only"
                />
                {t.titulo}
              </label>
            ))}
          </div>
        </fieldset>
        {tipo === "traslado" && (
          <div className="space-y-1.5">
            <label htmlFor="destino" className="block text-sm font-semibold">
              ¿A qué caja?
            </label>
            {destinos.length > 0 ? (
              <Selector
                id="destino"
                nombre="destino"
                valorInicial={String(destinos[0].id)}
                opciones={destinos.map((c) => ({
                  valor: String(c.id),
                  texto: c.nombre,
                  detalle: c.cajeros.join(", "),
                }))}
              />
            ) : (
              <p className="rounded-xl bg-fucsia-50 px-4 py-3 text-sm text-fucsia-700">
                No hay otra caja abierta. Ábrela primero en «Cambiar de caja».
              </p>
            )}
            {estado.errores?.destino && (
              <p className="text-sm text-fucsia-700">
                {estado.errores.destino}
              </p>
            )}
          </div>
        )}
        <Campo
          etiqueta="Monto"
          nombre="monto"
          sufijo="USD"
          inputMode="decimal"
          estado={estado}
        />
        <Campo
          etiqueta={tipo === "traslado" ? "Nota (opcional)" : "Motivo"}
          nombre="motivo"
          estado={estado}
          placeholder={
            tipo === "entrada"
              ? "Cambio que trajo el dueño"
              : tipo === "salida"
                ? "Pago al proveedor de fruta"
                : "Me pasé a la otra caja"
          }
        />
        <Aviso estado={estado} />
        <button
          type="submit"
          disabled={enviando}
          className="h-12 w-full rounded-full bg-fucsia-700 px-6 font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {enviando
            ? "Guardando…"
            : tipo === "traslado"
              ? "Llevar el efectivo"
              : tipo === "entrada"
                ? "Registrar entrada"
                : "Registrar salida"}
        </button>
      </form>

      {movimientos.length > 0 && (
        <section aria-label="Movimientos del turno">
          <h3 className="mb-2 text-sm font-semibold text-chocolate-600">
            En este turno
          </h3>
          <ul className="divide-y divide-chocolate/10 rounded-2xl bg-papel px-4">
            {movimientos.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="shrink-0 text-chocolate-600 whitespace-nowrap tabular-nums">
                  {horaCorta.format(m.creadoEn)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{m.motivo}</span>
                  <span className="block text-xs text-chocolate-600">
                    {m.usuario}
                  </span>
                </span>
                <span
                  className={`font-semibold tabular-nums ${m.tipo === "entrada" ? "text-verde" : "text-fucsia-700"}`}
                >
                  {m.tipo === "entrada" ? "+" : "−"}
                  {formatearDolares(m.montoCentavos)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
