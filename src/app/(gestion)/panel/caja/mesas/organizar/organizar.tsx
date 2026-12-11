"use client";

import { useActionState } from "react";
import { Aviso, BotonGuardar, Campo } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { crearMesaAccion, operarMesaAccion } from "./acciones";

type MesaEnUso = {
  id: number;
  nombre: string;
  capacidad: number;
  ocupada: boolean;
  padre: string | null;
};
type MesaDividida = {
  id: number;
  nombre: string;
  capacidad: number;
  partes: string[];
  sePuedeUnir: boolean;
};
type MesaQuitada = { id: number; nombre: string; capacidad: number };

const botonSecundario =
  "rounded-full border border-chocolate/20 px-4 py-2 text-sm font-semibold hover:border-chocolate disabled:cursor-not-allowed disabled:opacity-40";

export function NuevaMesa() {
  const [estado, enviar] = useActionState(crearMesaAccion, ESTADO_INICIAL);
  return (
    <form
      action={enviar}
      key={estado.ok ? estado.vez : "nueva"}
      className="space-y-3 rounded-3xl border border-chocolate/10 bg-white p-5"
    >
      <h2 className="text-xl">Nueva mesa</h2>
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <Campo
          etiqueta="Nombre"
          nombre="nombre"
          estado={estado}
          placeholder="Mesa 9, Patio…"
          required
        />
        <Campo
          etiqueta="Personas"
          nombre="capacidad"
          estado={estado}
          type="number"
          min={1}
          max={40}
          defaultValue="4"
        />
      </div>
      <Aviso estado={estado} />
      <BotonGuardar enviando="Creando…">Crear mesa</BotonGuardar>
    </form>
  );
}

export function FilaMesa({ mesa: m }: { mesa: MesaEnUso }) {
  const [estado, enviar, enviando] = useActionState(
    operarMesaAccion.bind(null, m.id),
    ESTADO_INICIAL,
  );
  return (
    <li className="rounded-3xl border border-chocolate/10 bg-white p-4">
      <form action={enviar} className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {m.ocupada && (
            <span className="rounded-full bg-fucsia-50 px-3 py-0.5 font-semibold text-fucsia-700">
              Ocupada
            </span>
          )}
          {m.padre && (
            <span className="text-chocolate-600">Parte de {m.padre}</span>
          )}
        </div>
        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          <Campo
            etiqueta="Nombre"
            nombre="nombre"
            estado={estado}
            defaultValue={m.nombre}
            aria-label={`Nombre de ${m.nombre}`}
          />
          <Campo
            etiqueta="Personas"
            nombre="capacidad"
            estado={estado}
            type="number"
            min={1}
            max={40}
            defaultValue={String(m.capacidad)}
            aria-label={`Personas en ${m.nombre}`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            name="operacion"
            value="guardar"
            disabled={enviando}
            className="rounded-full bg-fucsia-700 px-5 py-2 text-sm font-semibold text-white hover:bg-fucsia disabled:opacity-60"
          >
            Guardar
          </button>
          {!m.padre && (
            <>
              <button
                type="submit"
                name="operacion"
                value="dividir2"
                disabled={enviando || m.ocupada || m.capacidad < 4}
                aria-label={`Dividir ${m.nombre} en 2`}
                title={
                  m.capacidad < 4 ? "Hace falta una mesa de 4 o más" : undefined
                }
                className={botonSecundario}
              >
                Dividir en 2
              </button>
              {m.capacidad >= 6 && (
                <button
                  type="submit"
                  name="operacion"
                  value="dividir3"
                  disabled={enviando || m.ocupada}
                  aria-label={`Dividir ${m.nombre} en 3`}
                  className={botonSecundario}
                >
                  Dividir en 3
                </button>
              )}
              <button
                type="submit"
                name="operacion"
                value="quitar"
                disabled={enviando || m.ocupada}
                aria-label={`Quitar ${m.nombre}`}
                className="ml-auto rounded-full px-4 py-2 text-sm font-semibold text-fucsia-700 hover:bg-fucsia-50 disabled:opacity-40"
              >
                Quitar
              </button>
            </>
          )}
        </div>
        <Aviso estado={estado} />
      </form>
    </li>
  );
}

export function FilaDividida({ mesa: m }: { mesa: MesaDividida }) {
  const [estado, enviar, enviando] = useActionState(
    operarMesaAccion.bind(null, m.id),
    ESTADO_INICIAL,
  );
  return (
    <li className="rounded-3xl border border-dashed border-chocolate/25 bg-crema-200/50 p-4">
      <form
        action={enviar}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <p>
          <span className="font-semibold">{m.nombre}</span>{" "}
          <span className="text-sm text-chocolate-600">
            ({m.capacidad} personas) dividida en {m.partes.join(" y ")}
          </span>
        </p>
        <button
          type="submit"
          name="operacion"
          value="unir"
          disabled={enviando || !m.sePuedeUnir}
          aria-label={`Unir ${m.nombre}`}
          className={botonSecundario}
        >
          {m.sePuedeUnir ? "Unir otra vez" : "Unir (hay una parte ocupada)"}
        </button>
        <div className="basis-full empty:hidden">
          <Aviso estado={estado} />
        </div>
      </form>
    </li>
  );
}

export function FilaQuitada({ mesa: m }: { mesa: MesaQuitada }) {
  const [estado, enviar, enviando] = useActionState(
    operarMesaAccion.bind(null, m.id),
    ESTADO_INICIAL,
  );
  return (
    <li>
      <form
        action={enviar}
        className="flex items-center justify-between gap-3 py-2"
      >
        <span>
          {m.nombre}{" "}
          <span className="text-sm text-chocolate-600">
            · {m.capacidad} personas
          </span>
        </span>
        <button
          type="submit"
          name="operacion"
          value="volver"
          disabled={enviando}
          aria-label={`Volver a usar ${m.nombre}`}
          className={botonSecundario}
        >
          Volver a usar
        </button>
      </form>
      <Aviso estado={estado} />
    </li>
  );
}
