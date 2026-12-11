"use client";

import { useState } from "react";
import { SelloBanco } from "@/components/bancos/sello-banco";
import type { CuentaBancaria } from "@/datos/cuentas-bancarias";
import { bancoDe, NOMBRE_TIPO_CUENTA, textoDeCuenta } from "@/lib/bancos";

/**
 * Las cuentas del local, para dárselas al cliente que va a transferir:
 * se leen en voz alta, se muestran en la pantalla o se copian para
 * pegarlas en un chat.
 */
export function CuentasParaTransferir({
  cuentas,
}: {
  cuentas: CuentaBancaria[];
}) {
  const [copiada, setCopiada] = useState<number | null>(null);
  if (cuentas.length === 0) {
    return (
      <p className="rounded-2xl bg-crema-300/60 p-4 text-sm text-chocolate-600">
        No hay cuentas para transferencias. Administración las agrega en
        Ajustes.
      </p>
    );
  }

  async function copiar(c: CuentaBancaria) {
    try {
      await navigator.clipboard.writeText(textoDeCuenta(c));
      setCopiada(c.id);
      setTimeout(() => setCopiada((x) => (x === c.id ? null : x)), 2000);
    } catch {
      // Sin permiso para el portapapeles: los datos igual se ven en pantalla.
    }
  }

  return (
    <section aria-labelledby="titulo-transferir" className="space-y-2">
      <h3
        id="titulo-transferir"
        className="text-xs font-semibold tracking-wide text-chocolate-600 uppercase"
      >
        Cuentas del local
      </h3>
      <ul className="space-y-2">
        {cuentas.map((c) => {
          const banco = bancoDe(c.banco);
          return (
            <li
              key={c.id}
              className="flex items-center gap-3 rounded-2xl bg-papel p-3 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
            >
              <SelloBanco banco={c.banco} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">
                  {banco.nombre}{" "}
                  <span className="font-normal text-chocolate-600">
                    · {NOMBRE_TIPO_CUENTA[c.tipo]}
                  </span>
                </p>
                <p className="font-mono text-base tracking-wide tabular-nums">
                  {c.numero}
                </p>
                <p className="truncate text-chocolate-600">
                  {c.titular} · {c.identificacion}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copiar(c)}
                aria-label={`Copiar datos de la cuenta de ${banco.nombre}`}
                className="shrink-0 rounded-full border border-chocolate/20 px-3 py-2 text-xs font-semibold transition-colors hover:border-chocolate"
              >
                {copiada === c.id ? "¡Copiado!" : "Copiar"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
