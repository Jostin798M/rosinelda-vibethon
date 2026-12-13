"use client";

import { useActionState } from "react";
import type { Unidad } from "@/db/esquema";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearCantidad } from "@/lib/cantidades";
import { formatearDolares } from "@/lib/dinero";
import { diasHasta } from "@/lib/fechas";
import { bajaLoteAccion } from "../acciones";

export type LoteVista = {
  id: number;
  cantidadInicial: number;
  cantidadRestante: number;
  costoCentavos: number | null;
  entradaEn: Date;
  expiraEn: Date | null;
};

const dia = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  timeZone: "America/Guayaquil",
});

/** Cuándo vence, en palabras, y qué tan urgente es. */
function vencimiento(expira: Date | null) {
  if (!expira) return { texto: "No vence", tono: "" };
  const d = diasHasta(expira);
  if (d < 0)
    return {
      texto: `Venció hace ${-d} ${d === -1 ? "día" : "días"}`,
      tono: "bg-rojo/15 text-rojo-texto",
    };
  if (d === 0)
    return { texto: "Vence hoy", tono: "bg-rojo/15 text-rojo-texto" };
  if (d <= 3)
    return {
      texto: `Vence en ${d} ${d === 1 ? "día" : "días"}`,
      tono: "bg-amarillo/30",
    };
  return { texto: `Vence el ${dia.format(expira)}`, tono: "" };
}

function BotonBaja({ id, vencido }: { id: number; vencido: boolean }) {
  const [estado, enviar, enviando] = useActionState(
    bajaLoteAccion.bind(null, id),
    ESTADO_INICIAL,
  );
  return (
    <form action={enviar} className="contents">
      <input
        type="hidden"
        name="motivo"
        value={vencido ? "vencido" : "danado"}
      />
      <button
        type="submit"
        disabled={enviando}
        onClick={(e) => {
          if (
            !confirm(
              vencido
                ? "¿Botar lo que queda de este lote? Se registra como merma por vencimiento."
                : "¿Botar lo que queda de este lote? Se registra como merma por daño.",
            )
          )
            e.preventDefault();
        }}
        className={`h-9 shrink-0 rounded-full px-4 text-sm font-semibold disabled:opacity-50 ${vencido ? "bg-rojo text-white" : "border border-chocolate/20 hover:border-chocolate"}`}
      >
        {vencido ? "Dar de baja" : "Botar"}
      </button>
      {estado.ok === false && (
        <span className="text-sm text-fucsia-700">{estado.mensaje}</span>
      )}
    </form>
  );
}

/**
 * Lo que hay en bodega por lote, del que vence primero al último (es el
 * orden en que se usa). Lo vencido se puede dar de baja con un toque.
 */
export function Lotes({
  lotes,
  unidad,
  editable,
}: {
  lotes: LoteVista[];
  unidad: Unidad;
  editable: boolean;
}) {
  if (lotes.length === 0)
    return <p className="text-chocolate-600">No queda nada en bodega.</p>;
  return (
    <ol className="divide-y divide-chocolate/10 rounded-2xl border border-chocolate/10 bg-papel">
      {lotes.map((l) => {
        const v = vencimiento(l.expiraEn);
        const vencido = l.expiraEn ? diasHasta(l.expiraEn) < 0 : false;
        return (
          <li
            key={l.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-semibold tabular-nums">
                {formatearCantidad(l.cantidadRestante, unidad)}
                <span className="font-normal text-chocolate-600">
                  {" "}
                  de {formatearCantidad(l.cantidadInicial, unidad)}
                </span>
              </span>
              <span className="text-sm text-chocolate-600">
                Llegó el {dia.format(l.entradaEn)}
                {l.costoCentavos !== null &&
                  ` · costó ${formatearDolares(l.costoCentavos)}`}
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${v.tono || "bg-crema-200"}`}
            >
              {v.texto}
            </span>
            {editable && <BotonBaja id={l.id} vencido={vencido} />}
          </li>
        );
      })}
    </ol>
  );
}
