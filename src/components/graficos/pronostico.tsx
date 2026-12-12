"use client";

import { useState } from "react";
import { dolaresEje, escala } from "./columnas";

export type DiaPronostico = {
  etiqueta: string;
  eje: string;
  /** Lo vendido (días pasados). */
  real?: number;
  /** Lo esperado y su rango probable (días que vienen). */
  p10?: number;
  p50?: number;
  p90?: number;
  /** Texto extra del tooltip (por ejemplo, lo vendido hoy hasta ahora). */
  nota?: string;
};

const dolares = (c: number) =>
  `$${(c / 100).toLocaleString("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Lo vendido (columnas) y lo que se espera vender (una raya con su rango
 * probable sombreado). Al pasar el dedo o el mouse se ve el dato; para
 * lectores de pantalla va la misma información en una tabla.
 */
export function GraficoPronostico({
  titulo,
  dias,
}: {
  titulo: string;
  dias: DiaPronostico[];
}) {
  const [activa, setActiva] = useState<number | null>(null);
  const maximo = Math.max(
    ...dias.map((d) => Math.max(d.real ?? 0, d.p90 ?? 0)),
    0,
  );
  const { tope, pasos } = escala(maximo);
  const y = (v: number) => (v / tope) * 86;
  const d = activa !== null ? dias[activa] : null;

  return (
    <figure className="relative">
      <figcaption className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-chocolate-600">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-sm bg-serie-1" />
          Vendido
        </span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-0.5 w-3.5 rounded-full bg-serie-2"
          />
          Lo esperado
        </span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2.5 w-3.5 rounded-sm bg-serie-2/20"
          />
          Rango probable (8 de cada 10 días)
        </span>
      </figcaption>
      <div aria-hidden="true" className="flex gap-2">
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
        <div className="relative h-60 min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 bottom-6">
            <div className="absolute inset-x-0 bottom-0 border-t border-chocolate/20" />
            {pasos.map((p) => (
              <div
                key={p}
                className="absolute inset-x-0 border-t border-chocolate/8"
                style={{ bottom: `${y(p)}%` }}
              />
            ))}
          </div>
          <div className="absolute inset-0 flex">
            {dias.map((dia, i) => (
              <div
                key={dia.etiqueta}
                className="relative flex h-full min-w-0 flex-1 flex-col"
                onPointerEnter={() => setActiva(i)}
                onPointerLeave={() => setActiva((a) => (a === i ? null : a))}
                onPointerDown={() => setActiva(i)}
              >
                <div className="relative flex-1">
                  {activa === i && (
                    <div className="absolute inset-x-0.5 inset-y-0 rounded-md bg-chocolate/5" />
                  )}
                  {dia.p10 !== undefined && dia.p90 !== undefined && (
                    <div
                      className="absolute inset-x-[2px] bg-serie-2/20 first:rounded-t-sm"
                      style={{
                        bottom: `${y(dia.p10)}%`,
                        height: `${y(dia.p90) - y(dia.p10)}%`,
                      }}
                    />
                  )}
                  {dia.real !== undefined && dia.real > 0 && (
                    <div
                      className={`absolute bottom-0 left-1/2 w-[62%] max-w-6 -translate-x-1/2 rounded-t-[4px] ${dia.p50 !== undefined ? "bg-serie-1/45" : "bg-serie-1"}`}
                      style={{ height: `${y(dia.real)}%` }}
                    />
                  )}
                  {dia.p50 !== undefined && (
                    <div
                      className="absolute left-1/2 h-0.5 w-[78%] max-w-8 -translate-x-1/2 rounded-full bg-serie-2"
                      style={{ bottom: `${y(dia.p50)}%` }}
                    />
                  )}
                </div>
                <span
                  className={`h-6 truncate pt-1.5 text-center text-[0.7rem] text-chocolate-600 ${i % 2 === 1 ? "invisible sm:visible" : ""} ${dias.length > 24 && i % 3 !== 0 ? "sm:invisible" : ""}`}
                >
                  {dia.eje}
                </span>
              </div>
            ))}
          </div>
          {d && activa !== null && (
            <div
              className="pointer-events-none absolute z-10 w-max max-w-52 -translate-x-1/2 rounded-xl bg-cacao px-3 py-2 text-xs text-leche shadow-lg"
              style={{
                left: `clamp(5rem, ${((activa + 0.5) / dias.length) * 100}%, calc(100% - 5rem))`,
                bottom: `calc((100% - 1.5rem) * ${y(Math.max(d.real ?? 0, d.p90 ?? 0)) / 100} + 2rem)`,
              }}
            >
              <p className="font-semibold">{d.etiqueta}</p>
              {d.real !== undefined && d.p50 === undefined && (
                <p className="tabular-nums">Vendido {dolares(d.real)}</p>
              )}
              {d.p50 !== undefined && (
                <>
                  <p className="tabular-nums">Se espera {dolares(d.p50)}</p>
                  <p className="text-leche/70 tabular-nums">
                    Entre {dolares(d.p10 ?? d.p50)} y {dolares(d.p90 ?? d.p50)}
                  </p>
                </>
              )}
              {d.nota && <p className="text-leche/70">{d.nota}</p>}
            </div>
          )}
        </div>
      </div>
      <table className="sr-only">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Vendido</th>
            <th scope="col">Se espera</th>
            <th scope="col">Rango probable</th>
          </tr>
        </thead>
        <tbody>
          {dias.map((dia) => (
            <tr key={dia.etiqueta}>
              <th scope="row">{dia.etiqueta}</th>
              <td>{dia.real !== undefined ? dolares(dia.real) : "—"}</td>
              <td>{dia.p50 !== undefined ? dolares(dia.p50) : "—"}</td>
              <td>
                {dia.p10 !== undefined && dia.p90 !== undefined
                  ? `${dolares(dia.p10)} a ${dolares(dia.p90)}`
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
