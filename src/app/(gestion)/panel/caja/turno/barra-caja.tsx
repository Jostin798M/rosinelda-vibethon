"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { BurbujaAyuda } from "@/components/ui/burbuja-ayuda";
import { Aviso, Campo } from "@/components/ui/formulario";
import { Selector } from "@/components/ui/selector";
import type { CajaConTurno, ResumenTurno } from "@/datos/cajas";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { movimientoAccion } from "../turno-acciones";
import { CambiarCaja } from "./cambiar-caja";
import { horaCorta } from "./elegir-caja";

const claseBoton =
  "flex h-11 items-center gap-2 whitespace-nowrap rounded-full border border-chocolate/20 bg-papel px-4 text-sm font-semibold transition-colors hover:border-chocolate";

/** Íconos de la barra: trazo simple, del color del texto. */
function Icono({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[1.15rem] shrink-0"
    >
      <path d={d} />
    </svg>
  );
}
const ICONO = {
  cambiar: "M7 4 3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8",
  dinero:
    "M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6.5 12h.01M17.5 12h.01",
  cerrar: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
};

/** En qué caja se está cobrando, y lo que se hace con ella. */
export function BarraCaja({
  caja,
  turno,
  cajas,
  cajon,
}: {
  caja: { id: number; nombre: string };
  turno: {
    abiertoPor: string;
    abiertoEn: Date;
    ventas: number;
    movimientos: ResumenTurno["movimientos"];
  };
  cajas: CajaConTurno[];
  /** Lo que lleva el cajón (va con la persona si se cambia de caja). */
  cajon: { ventas: number; totalCentavos: number };
}) {
  const cambiar = useRef<HTMLDialogElement>(null);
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
        onClick={() => {
          setVezIntercambio((v) => v + 1);
          cambiar.current?.showModal();
        }}
        className={claseBoton}
      >
        <Icono d={ICONO.cambiar} />
        Cambiarme de caja
      </button>
      <button
        type="button"
        onClick={() => efectivo.current?.showModal()}
        className={claseBoton}
      >
        <Icono d={ICONO.dinero} />
        Efectivo
      </button>
      <Link
        href="/panel/cierres/cerrar"
        className="flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-chocolate px-4 text-sm font-semibold text-crema transition-colors hover:bg-chocolate-700"
      >
        <Icono d={ICONO.cerrar} />
        Cerrar caja
      </Link>

      <Dialogo
        ref={cambiar}
        titulo="Cambiarme de caja"
        ayuda="Te llevas tu cajón: el fondo, tus ventas y el efectivo. Antes de confirmar te decimos exactamente lo que va a pasar."
      >
        {vezIntercambio > 0 && (
          <CambiarCaja
            key={vezIntercambio}
            actual={caja}
            cajas={cajas}
            cajon={cajon}
            alTerminar={() => cambiar.current?.close()}
          />
        )}
      </Dialogo>
      <Dialogo
        ref={efectivo}
        titulo={`Efectivo de ${caja.nombre}`}
        ayuda="Dinero que entra o sale del cajón sin ser una venta. Queda anotado para que la caja cuadre al cerrar."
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
  {
    valor: "entrada",
    titulo: "Entra",
    explica:
      "Pones efectivo en el cajón sin que sea una venta. Por ejemplo, el dueño trae monedas para dar vuelto.",
  },
  {
    valor: "salida",
    titulo: "Sale",
    explica:
      "Sacas efectivo del cajón sin que sea una venta. Por ejemplo, le pagas al proveedor de fruta.",
  },
  {
    valor: "traslado",
    titulo: "Llevar a otra caja",
    explica:
      "Le pasas efectivo a la caja de un compañero, por ejemplo cuando se queda sin vuelto. Sale de tu cajón y entra al suyo en el mismo momento, así las dos cajas cuadran al cerrar.",
  },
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
          <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
            ¿Qué pasa con el efectivo?
            <BurbujaAyuda titulo="Las tres opciones">
              {TIPOS.map((t) => (
                <p key={t.valor}>
                  <span className="font-semibold text-leche">{t.titulo}: </span>
                  {t.explica}
                </p>
              ))}
              <p>
                Para cambiarte tú de caja no hace falta mover efectivo: usa
                «Cambiarme de caja» y tu cajón va contigo.
              </p>
            </BurbujaAyuda>
          </legend>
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
          <p className="mt-2 text-sm text-chocolate-600">
            {TIPOS.find((t) => t.valor === tipo)?.explica}
          </p>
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
                  detalle: c.ocupante
                    ? `La usa ${c.ocupante.nombre}`
                    : "Sin nadie",
                }))}
              />
            ) : (
              <p className="rounded-xl bg-fucsia-50 px-4 py-3 text-sm text-fucsia-700">
                No hay otra caja abierta. Solo se puede llevar efectivo a una
                caja que esté abierta.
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
                : "Se quedó sin vuelto"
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
