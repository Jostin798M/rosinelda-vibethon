"use client";

import { useActionState, useRef } from "react";
import { Aviso } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { cambiarMesaAccion } from "../../acciones";

export type MesaDestino = {
  id: number;
  nombre: string;
  capacidad: number;
  cuenta: { totalCentavos: number } | null;
};

/**
 * Cambio de mesa rápido: un toque en la mesa a la que se pasan. Si está
 * ocupada, las dos cuentas se juntan en esa mesa.
 */
export function CambiarMesa({
  pedidoId,
  mesas,
}: {
  pedidoId: number;
  mesas: MesaDestino[];
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [estado, enviar, enviando] = useActionState(
    cambiarMesaAccion.bind(null, pedidoId),
    ESTADO_INICIAL,
  );
  const libres = mesas.filter((m) => !m.cuenta);
  const ocupadas = mesas.filter((m) => m.cuenta);

  const boton = (m: MesaDestino) => (
    <button
      key={m.id}
      type="submit"
      name="destino"
      value={m.id}
      disabled={enviando}
      className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-[transform,border-color] active:scale-[0.97] disabled:opacity-50 ${
        m.cuenta
          ? "border-fucsia-700/30 bg-fucsia-50 hover:border-fucsia-700"
          : "border-chocolate/10 bg-white hover:border-chocolate/40"
      }`}
    >
      <span className="font-semibold">{m.nombre}</span>
      <span className="text-xs text-chocolate-600">
        {m.cuenta
          ? `Juntar · ${formatearDolares(m.cuenta.totalCentavos)}`
          : `${m.capacidad} personas`}
      </span>
    </button>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className="rounded-full border border-chocolate/20 px-4 py-2 text-sm font-semibold hover:border-chocolate"
      >
        Cambiar de mesa
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby="titulo-cambiar"
        className="m-auto max-h-[90dvh] w-[min(100%-2rem,32rem)] overflow-y-auto rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-chocolate/50 open:animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        <form action={enviar} className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="titulo-cambiar" className="text-2xl">
                ¿A qué mesa se pasan?
              </h2>
              <p className="text-sm text-chocolate-600">
                Toca la mesa. Todo lo pedido se va con ellos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
            >
              Cerrar
            </button>
          </div>
          <Aviso estado={estado} />
          {libres.length > 0 && (
            <section aria-label="Mesas libres" className="space-y-2">
              <h3 className="text-sm font-semibold text-chocolate-600">
                Libres
              </h3>
              <div className="grid grid-cols-3 gap-2">{libres.map(boton)}</div>
            </section>
          )}
          {ocupadas.length > 0 && (
            <section aria-label="Mesas ocupadas" className="space-y-2">
              <h3 className="text-sm font-semibold text-chocolate-600">
                Ocupadas: se juntan las cuentas
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {ocupadas.map(boton)}
              </div>
            </section>
          )}
        </form>
      </dialog>
    </>
  );
}
