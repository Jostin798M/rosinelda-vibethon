"use client";

import { useActionState, useState } from "react";
import { Aviso, Campo } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { revisarDescuadreAccion } from "./acciones";

const aTexto = (centavos: number) =>
  (centavos / 100).toFixed(2).replace(".", ",");
const aCentavosSuave = (texto: string) => {
  const n = Number(texto.trim().replace(/^\$/, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
};

/**
 * La decisión de administración sobre un cierre que no cuadró. Si faltó,
 * propone repartirlo entre quienes atendieron según lo que cobró cada
 * uno; los montos se pueden cambiar (0 = no se le descuenta).
 */
export function RevisarDescuadre({
  turnoId,
  diferenciaCentavos,
  personas,
}: {
  turnoId: number;
  diferenciaCentavos: number;
  personas: {
    usuarioId: string;
    nombre: string;
    cobroCentavos: number;
    sugeridoCentavos: number;
  }[];
}) {
  const [estado, enviar, enviando] = useActionState(
    revisarDescuadreAccion.bind(null, turnoId),
    ESTADO_INICIAL,
  );
  const falta = diferenciaCentavos < 0;
  const faltante = -diferenciaCentavos;
  const [montos, setMontos] = useState(() =>
    Object.fromEntries(
      personas.map((p) => [p.usuarioId, aTexto(p.sugeridoCentavos)]),
    ),
  );
  const suma = Object.values(montos).reduce((s, m) => s + aCentavosSuave(m), 0);

  return (
    <form
      action={enviar}
      className="space-y-5 rounded-3xl border-2 border-fucsia-700/30 bg-fucsia-50 p-6 print:hidden"
    >
      <div>
        <h2 className="font-titulo text-2xl">¿Das el visto bueno?</h2>
        <p className="mt-1 text-sm text-chocolate-600">
          {falta
            ? `Faltaron ${formatearDolares(faltante)}. Con el visto bueno se les descuenta a quienes atendieron, según lo que cobró cada uno. Puedes cambiar los montos; pon 0 para no descontarle a alguien.`
            : `Sobraron ${formatearDolares(diferenciaCentavos)}. Con el visto bueno quedan registrados como sobrante de la caja.`}
        </p>
      </div>

      {falta && (
        <fieldset className="space-y-3">
          <legend className="sr-only">
            Cuánto se descuenta a cada persona
          </legend>
          {personas.length === 0 && (
            <p className="text-sm">
              Nadie cobró en este turno: no hay a quién descontar.
            </p>
          )}
          {personas.map((p) => (
            <div
              key={p.usuarioId}
              className="grid items-end gap-3 rounded-2xl bg-papel p-4 sm:grid-cols-[1fr_11rem]"
            >
              <div>
                <p className="font-semibold">{p.nombre}</p>
                <p className="text-sm text-chocolate-600">
                  Cobró {formatearDolares(p.cobroCentavos)} en este turno
                </p>
              </div>
              <Campo
                etiqueta={`Descontar a ${p.nombre.split(" ")[0]}`}
                nombre={`descuento:${p.usuarioId}`}
                sufijo="USD"
                inputMode="decimal"
                value={montos[p.usuarioId] ?? ""}
                onChange={(e) =>
                  setMontos((m) => ({ ...m, [p.usuarioId]: e.target.value }))
                }
                estado={estado}
              />
            </div>
          ))}
          <p
            className={`text-sm font-semibold ${suma > faltante ? "text-rojo" : ""}`}
            aria-live="polite"
          >
            Se descuentan {formatearDolares(suma)} de{" "}
            {formatearDolares(faltante)}
            {suma > faltante
              ? ": es más de lo que faltó."
              : suma < faltante
                ? ` (el local asume ${formatearDolares(faltante - suma)}).`
                : "."}
          </p>
        </fieldset>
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
          placeholder="Por ejemplo: hablé con Mayra, se descuenta en la quincena."
          className="w-full rounded-2xl border border-chocolate/20 bg-papel px-4 py-3 text-base"
        />
      </div>

      <Aviso estado={estado} />

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="submit"
          name="decision"
          value="si"
          disabled={enviando || (falta && suma > faltante)}
          className="h-14 rounded-full bg-fucsia-700 px-6 text-lg font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
        >
          Dar visto bueno
        </button>
        <button
          type="submit"
          name="decision"
          value="no"
          disabled={enviando}
          className="h-14 rounded-full border-2 border-chocolate/25 bg-papel px-6 text-lg font-semibold transition-colors hover:border-chocolate disabled:opacity-50"
        >
          No dar visto bueno
        </button>
      </div>
      <p className="text-center text-xs text-chocolate-600">
        Sin visto bueno no se descuenta nada a nadie; la diferencia queda
        anotada en el cierre.
      </p>
    </form>
  );
}
