"use client";

import { useActionState } from "react";
import { Aviso } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { revisarDescuadreAccion } from "./acciones";

/**
 * La decisión de administración sobre un cierre que no cuadró.
 * - Visto bueno: lo que faltó lo pone el local (lo que sobró se acepta).
 * - Sin visto bueno (solo si faltó): se descuenta entero a quien cerró.
 */
export function RevisarDescuadre({
  turnoId,
  diferenciaCentavos,
  cerradoPor,
}: {
  turnoId: number;
  diferenciaCentavos: number;
  cerradoPor: string;
}) {
  const [estado, enviar, enviando] = useActionState(
    revisarDescuadreAccion.bind(null, turnoId),
    ESTADO_INICIAL,
  );
  const falta = diferenciaCentavos < 0;
  const monto = formatearDolares(Math.abs(diferenciaCentavos));

  return (
    <form
      action={enviar}
      className="space-y-5 rounded-3xl border-2 border-fucsia-700/30 bg-fucsia-50 p-6 print:hidden"
    >
      <div>
        <h2 className="font-titulo text-2xl">¿Das el visto bueno?</h2>
        <p className="mt-1 text-sm text-chocolate-600">
          {falta
            ? `Faltaron ${monto} al cerrar.`
            : `Sobraron ${monto}. Ese dinero no se suma a la caja: queda aparte como sobrante.`}
        </p>
      </div>

      {falta && (
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-papel p-4">
            <dt className="font-semibold">Con visto bueno</dt>
            <dd className="text-sm text-chocolate-600">
              El local pone los {monto} de sus ganancias. No se le descuenta a
              nadie.
            </dd>
          </div>
          <div className="rounded-2xl bg-papel p-4">
            <dt className="font-semibold">Sin visto bueno</dt>
            <dd className="text-sm text-chocolate-600">
              Se le descuentan los {monto} del sueldo a {cerradoPor}, que cerró
              la caja.
            </dd>
          </div>
        </dl>
      )}

      <div className="space-y-1.5">
        <label htmlFor="nota-revision" className="block text-sm font-semibold">
          Nota (opcional)
        </label>
        <textarea
          id="nota-revision"
          name="nota"
          rows={2}
          maxLength={300}
          defaultValue={estado.valores?.nota}
          placeholder="Por ejemplo: fue un vuelto mal dado."
          className="w-full rounded-2xl border border-chocolate/20 bg-papel px-4 py-3 text-base"
        />
      </div>

      <Aviso estado={estado} />

      <div className={`grid gap-3 ${falta ? "sm:grid-cols-2" : ""}`}>
        <button
          type="submit"
          name="decision"
          value="visto_bueno"
          disabled={enviando}
          className="h-14 rounded-full bg-fucsia-700 px-6 text-lg font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
        >
          Dar visto bueno
        </button>
        {falta && (
          <button
            type="submit"
            name="decision"
            value="descontar"
            disabled={enviando}
            className="h-14 rounded-full border-2 border-chocolate/25 bg-papel px-6 text-lg font-semibold transition-colors hover:border-chocolate disabled:opacity-50"
          >
            No dar visto bueno
          </button>
        )}
      </div>
    </form>
  );
}
