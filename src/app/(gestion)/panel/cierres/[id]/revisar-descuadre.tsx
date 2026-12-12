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
 * La decisión de administración sobre un cierre que no cuadró.
 * - Visto bueno: se acepta que sobró o faltó; no se descuenta a nadie.
 * - Sin visto bueno (solo si faltó): se decide quién lo pone, el sueldo de
 *   quienes atendieron (propuesto según lo que cobró cada uno) o el local.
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
  const [sinVisto, setSinVisto] = useState(
    () => estado.valores?.decision === "descontar",
  );
  const [quien, setQuien] = useState<"descontar" | "local">(
    personas.length > 0 ? "descontar" : "local",
  );
  const [montos, setMontos] = useState(() =>
    Object.fromEntries(
      personas.map((p) => [p.usuarioId, aTexto(p.sugeridoCentavos)]),
    ),
  );
  const suma = Object.values(montos).reduce((s, m) => s + aCentavosSuave(m), 0);
  const nombre = (p: { nombre: string }) => p.nombre.split(" ")[0];

  const nota = (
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
        placeholder={
          sinVisto
            ? "Por ejemplo: hablé con Mayra, se descuenta en la quincena."
            : "Por ejemplo: fue un vuelto mal dado, no pasa nada."
        }
        className="w-full rounded-2xl border border-chocolate/20 bg-papel px-4 py-3 text-base"
      />
    </div>
  );

  return (
    <form
      action={enviar}
      className="space-y-5 rounded-3xl border-2 border-fucsia-700/30 bg-fucsia-50 p-6 print:hidden"
    >
      {!sinVisto ? (
        <>
          <div>
            <h2 className="font-titulo text-2xl">¿Das el visto bueno?</h2>
            <p className="mt-1 text-sm text-chocolate-600">
              {falta
                ? `Faltaron ${formatearDolares(faltante)}. Si das el visto bueno, se acepta y no se le descuenta a nadie. Si no lo das, decides si se descuenta del sueldo de quien atendió o lo pone el local.`
                : `Sobraron ${formatearDolares(diferenciaCentavos)}. Ese dinero no se suma a la caja: queda aparte como sobrante. Con el visto bueno se acepta.`}
            </p>
          </div>
          {nota}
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
                type="button"
                onClick={() => setSinVisto(true)}
                className="h-14 rounded-full border-2 border-chocolate/25 bg-papel px-6 text-lg font-semibold transition-colors hover:border-chocolate"
              >
                No dar visto bueno
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <div>
            <p className="text-sm font-semibold text-fucsia-700">
              Sin visto bueno
            </p>
            <h2 className="font-titulo text-2xl">
              ¿Quién pone los {formatearDolares(faltante)}?
            </h2>
          </div>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Quién pone lo que faltó</legend>
            {(
              [
                [
                  "descontar",
                  "Se descuenta del sueldo",
                  "A quienes atendieron, según lo que cobró cada uno.",
                ],
                [
                  "local",
                  "Lo pone el local",
                  "Sale de las ganancias. No se le descuenta a nadie.",
                ],
              ] as const
            ).map(([valor, titulo, texto]) => (
              <label
                key={valor}
                className={`cursor-pointer rounded-2xl border-2 bg-papel p-4 transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 ${quien === valor ? "border-fucsia-700" : "border-transparent"}`}
              >
                <input
                  type="radio"
                  name="decision"
                  value={valor}
                  checked={quien === valor}
                  disabled={valor === "descontar" && personas.length === 0}
                  onChange={() => setQuien(valor)}
                  className="sr-only"
                />
                <span className="block font-semibold">{titulo}</span>
                <span className="block text-sm text-chocolate-600">
                  {texto}
                </span>
              </label>
            ))}
          </fieldset>

          {quien === "descontar" && (
            <fieldset className="space-y-3">
              <legend className="sr-only">
                Cuánto se descuenta a cada persona
              </legend>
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
                    etiqueta={`Descontar a ${nombre(p)}`}
                    nombre={`descuento:${p.usuarioId}`}
                    sufijo="USD"
                    inputMode="decimal"
                    value={montos[p.usuarioId] ?? ""}
                    onChange={(e) =>
                      setMontos((m) => ({
                        ...m,
                        [p.usuarioId]: e.target.value,
                      }))
                    }
                    estado={estado}
                  />
                </div>
              ))}
              <p
                className={`text-sm font-semibold ${suma > faltante ? "text-rojo" : ""}`}
                aria-live="polite"
              >
                Del sueldo: {formatearDolares(Math.min(suma, faltante))}
                {suma > faltante
                  ? `. Es más de lo que faltó (${formatearDolares(faltante)}).`
                  : suma < faltante
                    ? ` · Lo pone el local: ${formatearDolares(faltante - suma)}`
                    : ""}
              </p>
            </fieldset>
          )}

          {nota}
          <Aviso estado={estado} />
          <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
            <button
              type="button"
              onClick={() => setSinVisto(false)}
              className="h-14 rounded-full border-2 border-chocolate/25 bg-papel px-6 font-semibold transition-colors hover:border-chocolate"
            >
              Volver
            </button>
            <button
              type="submit"
              disabled={
                enviando ||
                (quien === "descontar" && (suma > faltante || suma === 0))
              }
              className="h-14 rounded-full bg-fucsia-700 px-6 text-lg font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {quien === "local"
                ? `El local pone ${formatearDolares(faltante)}`
                : "Guardar el descuento"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
