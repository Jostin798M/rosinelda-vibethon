"use client";

import { formatearDolares } from "@/lib/dinero";

const PARA_PREMIO = 10;

type Info = {
  compras: number;
  premios: number;
  faltan: number;
  canje:
    | { premioCentavos: number; totalCentavos: number }
    | { error: string }
    | null;
};

/**
 * La tarjeta de sellos del cliente en el cobro: diez casillas, una por
 * compra. Con las diez llenas puede canjear su helado gratis.
 */
export function PuntosCliente({
  info,
  canjear,
  alCanjear,
}: {
  info: Info;
  canjear: boolean;
  alCanjear: (v: boolean) => void;
}) {
  const llenas = Math.min(info.compras, PARA_PREMIO);
  const canje = info.canje;
  const error = canje && "error" in canje ? canje.error : null;
  return (
    <div className="space-y-3 rounded-2xl border border-chocolate/10 bg-crema-200/60 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold">Tarjeta de sellos</p>
        <p className="text-sm text-chocolate-600 tabular-nums">
          {llenas} de {PARA_PREMIO}
        </p>
      </div>
      <ol
        className="grid grid-cols-10 gap-1.5"
        aria-label={`${llenas} de ${PARA_PREMIO} compras`}
      >
        {Array.from({ length: PARA_PREMIO }, (_, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: casillas fijas.
            key={i}
            className={`aspect-square rounded-full border-2 ${
              i < llenas
                ? "border-fucsia-700 bg-fucsia-700"
                : "border-chocolate/20 bg-crema"
            } ${i === PARA_PREMIO - 1 ? "outline-2 outline-offset-2 outline-fucsia-700/30 outline-dashed" : ""}`}
          />
        ))}
      </ol>
      {info.premios > 0 ? (
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-semibold">
              Canjear su helado gratis
            </span>
            <span className="block text-sm text-chocolate-600">
              {error
                ? error
                : canje && "premioCentavos" in canje
                  ? `Se descuenta ${formatearDolares(canje.premioCentavos)}: la copa o bola más cara del pedido.`
                  : "Se descuenta la copa o bola más cara del pedido."}
            </span>
          </span>
          <input
            type="checkbox"
            name="canjear"
            checked={canjear && !error}
            disabled={Boolean(error)}
            onChange={(e) => alCanjear(e.target.checked)}
            className="size-5 accent-fucsia-700"
          />
        </label>
      ) : (
        <p className="text-sm text-chocolate-600">
          {info.faltan === 1
            ? "Con esta compra completa su tarjeta: la próxima, un helado gratis."
            : `Le faltan ${info.faltan} compras para su helado gratis (esta suma una).`}
        </p>
      )}
    </div>
  );
}
