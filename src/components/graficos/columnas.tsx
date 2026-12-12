"use client";

import { useState } from "react";

export type Columna = {
  etiqueta: string;
  /** Etiqueta corta para el eje (por ejemplo «15h» o «sáb 12»). */
  eje: string;
  valor: number;
  texto: string;
  detalle?: string;
  /** Valor del periodo con que se compara (la raya gris). */
  antes?: number;
  antesTexto?: string;
};

/** Dólares redondos para el eje (los valores van en centavos): $50, $1,2 mil. */
export function dolaresEje(centavos: number) {
  const d = centavos / 100;
  if (d >= 1000)
    return `$${(d / 1000).toLocaleString("es-EC", { maximumFractionDigits: 1 })} mil`;
  return `$${Math.round(d)}`;
}

/** Números redondos para las líneas guía: 0, 50, 100… */
export function escala(maximo: number) {
  if (maximo <= 0) return { tope: 1, pasos: [] as number[] };
  const bruto = maximo / 3;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso =
    [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ??
    10 * potencia;
  const tope = Math.ceil(maximo / paso) * paso;
  return {
    tope,
    pasos: Array.from(
      { length: Math.round(tope / paso) },
      (_, i) => (i + 1) * paso,
    ),
  };
}

/**
 * Columnas (una serie) con la referencia del periodo anterior como una
 * raya gris en cada columna. Al pasar el dedo o el mouse se ve el dato
 * exacto. Para lectores de pantalla va la misma información en una tabla.
 */
export function Columnas({
  titulo,
  columnas,
  nombreAntes,
  resaltar,
}: {
  titulo: string;
  columnas: Columna[];
  nombreAntes?: string;
  /** Columna en color fuerte (por ejemplo, hoy); las demás más suaves. */
  resaltar?: number;
}) {
  const [activa, setActiva] = useState<number | null>(null);
  const maximo = Math.max(
    ...columnas.map((c) => Math.max(c.valor, c.antes ?? 0)),
    0,
  );
  const { tope, pasos } = escala(maximo);
  const conAntes = columnas.some((c) => c.antes !== undefined);
  const muchas = columnas.length > 8;
  const c = activa !== null ? columnas[activa] : null;

  return (
    <figure className="relative">
      {conAntes && nombreAntes && (
        <figcaption className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-chocolate-600">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm bg-serie-1"
            />
            {titulo}
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-3.5 rounded-full bg-chocolate-600"
            />
            {nombreAntes}
          </span>
        </figcaption>
      )}
      <div aria-hidden="true" className="flex gap-2">
        {/* Eje de valores */}
        <div className="relative w-10 shrink-0 text-right text-[0.7rem] tabular-nums text-chocolate-600">
          {pasos.map((p) => (
            <span
              key={p}
              className="absolute right-0 -translate-y-1/2"
              style={{
                bottom: `calc((100% - 1.5rem) * ${(p / tope) * 0.86} + 1.5rem)`,
              }}
            >
              {dolaresEje(p)}
            </span>
          ))}
        </div>
        <div className="relative h-56 min-w-0 flex-1">
          {/* Líneas guía */}
          <div className="absolute inset-x-0 top-0 bottom-6">
            <div className="absolute inset-x-0 bottom-0 border-t border-chocolate/20" />
            {pasos.map((p) => (
              <div
                key={p}
                className="absolute inset-x-0 border-t border-chocolate/8"
                style={{ bottom: `${(p / tope) * 86}%` }}
              />
            ))}
          </div>
          <div className="absolute inset-0 flex">
            {columnas.map((col, i) => {
              const alto = (col.valor / tope) * 86;
              const fuerte = resaltar === undefined || resaltar === i;
              return (
                <div
                  key={col.etiqueta}
                  className="group relative flex h-full min-w-0 flex-1 flex-col"
                  onPointerEnter={() => setActiva(i)}
                  onPointerLeave={() => setActiva((a) => (a === i ? null : a))}
                  onPointerDown={() => setActiva(i)}
                >
                  <div className="relative flex-1">
                    {activa === i && (
                      <div className="absolute inset-x-0.5 top-0 bottom-0 rounded-md bg-chocolate/5" />
                    )}
                    {col.valor > 0 && (
                      <div
                        className={`absolute bottom-0 left-1/2 w-[62%] max-w-6 -translate-x-1/2 rounded-t-[4px] transition-[height,opacity] duration-500 ${fuerte ? "bg-serie-1" : "bg-serie-1/35"} ${activa !== null && activa !== i ? "opacity-70" : ""}`}
                        style={{ height: `${alto}%` }}
                      />
                    )}
                    {col.antes !== undefined && col.antes > 0 && (
                      <div
                        className="absolute left-1/2 h-0.5 w-[78%] max-w-8 -translate-x-1/2 rounded-full bg-chocolate-600"
                        style={{ bottom: `${(col.antes / tope) * 86}%` }}
                      />
                    )}
                  </div>
                  <span
                    className={`h-6 truncate pt-1.5 text-center text-[0.7rem] text-chocolate-600 ${muchas && i % 2 === 1 ? "invisible sm:visible" : ""} ${columnas.length > 24 && i % 3 !== 0 ? "sm:invisible" : ""}`}
                  >
                    {col.eje}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Dato exacto */}
          {c && activa !== null && (
            <div
              className="pointer-events-none absolute z-10 w-max max-w-48 -translate-x-1/2 rounded-xl bg-cacao px-3 py-2 text-xs text-leche shadow-lg"
              style={{
                left: `clamp(4.5rem, ${((activa + 0.5) / columnas.length) * 100}%, calc(100% - 4.5rem))`,
                bottom: `calc((100% - 1.5rem) * ${(Math.max(c.valor, c.antes ?? 0) / tope) * 0.86} + 2rem)`,
              }}
            >
              <p className="font-semibold">{c.etiqueta}</p>
              <p className="tabular-nums">
                {c.texto}
                {c.detalle ? ` · ${c.detalle}` : ""}
              </p>
              {c.antesTexto && (
                <p className="text-leche/70 tabular-nums">
                  {nombreAntes}: {c.antesTexto}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <table className="sr-only">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Cuándo</th>
            <th scope="col">Vendido</th>
            {conAntes && <th scope="col">{nombreAntes}</th>}
          </tr>
        </thead>
        <tbody>
          {columnas.map((col) => (
            <tr key={col.etiqueta}>
              <th scope="row">{col.etiqueta}</th>
              <td>
                {col.texto}
                {col.detalle ? ` (${col.detalle})` : ""}
              </td>
              {conAntes && <td>{col.antesTexto ?? "—"}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
