"use client";

import { useActionState } from "react";
import { Aviso } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { liberarCajaAccion } from "./acciones";

/**
 * Para cuando alguien se fue sin cerrar su caja: administración la libera
 * y queda abierta sin nadie, para que otra persona entre y la cierre.
 */
export function LiberarCaja({
  turnoId,
  caja,
  ocupante,
}: {
  turnoId: number;
  caja: string;
  ocupante: string;
}) {
  const [estado, enviar, enviando] = useActionState(
    liberarCajaAccion.bind(null, turnoId),
    ESTADO_INICIAL,
  );
  return (
    <form
      action={enviar}
      className="space-y-3 rounded-2xl bg-crema px-5 py-4 text-sm print:hidden"
    >
      <p>
        <span className="font-semibold">Ahora la usa {ocupante}.</span> Si se
        fue sin cerrarla, libérala: {caja} queda abierta con su dinero y quien
        entre a ella puede contarla y cerrarla.
      </p>
      <Aviso estado={estado} />
      {!estado.ok && (
        <button
          type="submit"
          disabled={enviando}
          onClick={(e) => {
            if (!confirm(`¿Sacar a ${ocupante} de ${caja}?`))
              e.preventDefault();
          }}
          className="h-10 rounded-full border border-chocolate/20 px-4 font-semibold transition-colors hover:border-chocolate disabled:opacity-60"
        >
          Liberar {caja}
        </button>
      )}
    </form>
  );
}
