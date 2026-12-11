"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Aviso } from "@/components/ui/formulario";
import type { CajaConTurno } from "@/datos/cajas";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import {
  cambiarActivaCajaAccion,
  guardarCajaAccion,
  quitarCajaAccion,
} from "./acciones";

const claseNombre =
  "h-11 min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-3 font-semibold outline-none transition-colors hover:border-chocolate/15 focus:border-fucsia-700 focus:bg-papel";

/** Cuántas cajas tiene el local y cómo se llaman. */
export function Cajas({ cajas }: { cajas: CajaConTurno[] }) {
  const [aviso, setAviso] = useState<EstadoAccion>(ESTADO_INICIAL);
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-chocolate/10 rounded-3xl bg-papel px-3 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
        {cajas.map((c) => (
          <FilaCaja
            key={c.id}
            caja={c}
            alAvisar={setAviso}
            puedeQuitar={cajas.length > 1}
          />
        ))}
        <NuevaCaja siguiente={cajas.length + 1} alAvisar={setAviso} />
      </ul>
      <Aviso estado={aviso} />
    </div>
  );
}

function FilaCaja({
  caja: c,
  alAvisar,
  puedeQuitar,
}: {
  caja: CajaConTurno;
  alAvisar: (e: EstadoAccion) => void;
  puedeQuitar: boolean;
}) {
  const [estado, enviar] = useActionState(
    guardarCajaAccion.bind(null, c.id),
    ESTADO_INICIAL,
  );
  const [ocupado, iniciar] = useTransition();
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.mensaje) alAvisar(estado);
  }, [estado, alAvisar]);
  const ejecutar = (accion: () => Promise<EstadoAccion>) =>
    iniciar(async () => alAvisar(await accion()));

  return (
    <li className="flex flex-wrap items-center gap-2 py-2">
      <span
        aria-hidden
        className={`ml-2 size-2.5 shrink-0 rounded-full ${c.turno ? "bg-verde" : c.activa ? "bg-chocolate/25" : "bg-transparent ring-1 ring-chocolate/30"}`}
      />
      <form ref={formulario} action={enviar} className="flex min-w-40 flex-1">
        <input
          name="nombre"
          aria-label={`Nombre de ${c.nombre}`}
          defaultValue={c.nombre}
          maxLength={40}
          onBlur={(e) => {
            if (e.target.value.trim() && e.target.value !== c.nombre)
              formulario.current?.requestSubmit();
          }}
          className={claseNombre}
        />
      </form>
      <span className="text-sm text-chocolate-600">
        {c.turno
          ? `Abierta · ${c.turno.abiertoPor}`
          : c.activa
            ? "Cerrada"
            : "Pausada"}
      </span>
      <span className="flex">
        <button
          type="button"
          disabled={ocupado}
          onClick={() =>
            ejecutar(() => cambiarActivaCajaAccion(c.id, !c.activa))
          }
          className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-crema-300/60 disabled:opacity-60"
        >
          {c.activa ? "Pausar" : "Reanudar"}
        </button>
        {puedeQuitar && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => ejecutar(() => quitarCajaAccion(c.id))}
            aria-label={`Quitar ${c.nombre}`}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:text-fucsia-700 disabled:opacity-60"
          >
            Quitar
          </button>
        )}
      </span>
    </li>
  );
}

function NuevaCaja({
  siguiente,
  alAvisar,
}: {
  siguiente: number;
  alAvisar: (e: EstadoAccion) => void;
}) {
  const [estado, enviar, enviando] = useActionState(
    guardarCajaAccion.bind(null, null),
    ESTADO_INICIAL,
  );
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.mensaje) alAvisar(estado);
    if (estado.ok) formulario.current?.reset();
  }, [estado, alAvisar]);
  return (
    <li className="py-2">
      <form ref={formulario} action={enviar} className="flex gap-2">
        <input
          name="nombre"
          aria-label="Nombre de la caja nueva"
          placeholder={`Caja ${siguiente}`}
          defaultValue={`Caja ${siguiente}`}
          key={siguiente}
          maxLength={40}
          className={`${claseNombre} border-dashed border-chocolate/20`}
        />
        <button
          type="submit"
          disabled={enviando}
          className="h-11 rounded-full bg-chocolate px-5 text-sm font-semibold text-crema disabled:opacity-60"
        >
          + Agregar caja
        </button>
      </form>
    </li>
  );
}
