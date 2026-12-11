"use client";

import { useActionState, useState } from "react";
import { Aviso, BotonGuardar, Campo } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { anularAccion } from "../acciones";

export function BotonImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full border border-chocolate/20 px-5 py-2.5 text-sm font-semibold hover:border-chocolate"
    >
      Imprimir
    </button>
  );
}

/** Solo administración. Pide el motivo antes de anular. */
export function AnularFactura({ ventaId }: { ventaId: number }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, enviar] = useActionState(
    anularAccion.bind(null, ventaId),
    ESTADO_INICIAL,
  );
  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rounded-full px-5 py-2.5 text-sm font-semibold text-fucsia-700 hover:bg-fucsia-50"
      >
        Anular factura
      </button>
    );
  }
  return (
    <form
      action={enviar}
      className="w-full space-y-3 rounded-2xl border border-fucsia-700/30 bg-fucsia-50/50 p-4"
    >
      <Campo
        etiqueta="Motivo de la anulación"
        nombre="motivo"
        estado={estado}
        ayuda="Queda registrado. Los insumos de esta venta vuelven a la bodega."
        autoFocus
        required
        minLength={5}
      />
      <Aviso estado={estado} />
      <div className="flex flex-wrap gap-2">
        <BotonGuardar enviando="Anulando…">Anular</BotonGuardar>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="px-4 text-sm font-semibold text-chocolate-600"
        >
          No anular
        </button>
      </div>
    </form>
  );
}
