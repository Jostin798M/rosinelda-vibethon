/**
 * Piezas comunes de los dos paneles de inicio (administración y caja).
 */
import Link from "next/link";
import type { ReactNode } from "react";
import {
  NOMBRE_PERIODO_PANEL,
  PERIODOS_PANEL,
  type PeriodoPanel,
} from "@/datos/resumen";
import type { MetodoPago } from "@/db/esquema";

export const FORMA_PAGO: Record<MetodoPago, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
};

export const COLOR_PAGO: Record<MetodoPago, string> = {
  efectivo: "bg-serie-1",
  tarjeta: "bg-serie-2",
  transferencia: "bg-serie-3",
};

export const EN_PERIODO: Record<PeriodoPanel, string> = {
  hoy: "hoy",
  ayer: "ayer",
  semana: "en 7 días",
  mes: "este mes",
};

const tarjeta =
  "rounded-3xl bg-papel p-5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:p-6";

/** Una sección del panel: título, ayuda corta y, a la derecha, un enlace. */
export function Bloque({
  titulo,
  ayuda,
  accion,
  children,
  className = "",
  nivel = 2,
}: {
  titulo: string;
  ayuda?: string;
  accion?: { href: string; texto: string };
  children: ReactNode;
  className?: string;
  /** Dentro de una sección del panel, el título es h3. */
  nivel?: 2 | 3;
}) {
  const Titulo = nivel === 2 ? "h2" : "h3";
  return (
    <section className={`${tarjeta} min-w-0 ${className}`} aria-label={titulo}>
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <Titulo className="text-xl">{titulo}</Titulo>
          {ayuda && (
            <p className="mt-0.5 text-sm text-chocolate-600">{ayuda}</p>
          )}
        </div>
        {accion && (
          <Link
            href={accion.href}
            className="shrink-0 text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
          >
            {accion.texto}
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

/** Una cifra suelta: nombre, número grande y una línea de contexto. */
export function Cifra({
  nombre,
  valor,
  contexto,
  children,
  grande = false,
}: {
  nombre: string;
  valor: string;
  contexto?: ReactNode;
  children?: ReactNode;
  grande?: boolean;
}) {
  return (
    <div className={`${tarjeta} flex min-w-0 flex-col`}>
      <dt className="text-sm text-chocolate-600">{nombre}</dt>
      <dd
        className={`mt-1 font-titulo tabular-nums ${grande ? "text-5xl" : "text-3xl"}`}
      >
        {valor}
      </dd>
      {contexto && (
        <dd className="mt-1.5 text-sm text-chocolate-600">{contexto}</dd>
      )}
      {children}
    </div>
  );
}

/** «▲ 12 % más que…» con flecha y palabras (no solo color). */
export function Cambio({
  porcentaje,
  frente,
}: {
  porcentaje: number | null;
  frente: string;
}) {
  if (porcentaje === null) return <>Sin ventas en {frente} para comparar</>;
  if (porcentaje === 0) return <>Igual que {frente}</>;
  const sube = porcentaje > 0;
  return (
    <>
      <span className="font-semibold text-chocolate">
        <span aria-hidden="true">{sube ? "▲" : "▼"}</span>{" "}
        {Math.abs(porcentaje)} % {sube ? "más" : "menos"}
      </span>{" "}
      que {frente}
    </>
  );
}

/** Hoy · Ayer · 7 días · Este mes. */
export function ElegirPeriodo({ actual }: { actual: PeriodoPanel }) {
  return (
    <nav
      aria-label="Periodo"
      className="flex gap-1 rounded-full bg-crema-200 p-1 sin-barra overflow-x-auto"
    >
      {PERIODOS_PANEL.map((p) => (
        <Link
          key={p}
          href={p === "hoy" ? "/panel/informe" : `/panel/informe?periodo=${p}`}
          scroll={false}
          aria-current={p === actual ? "page" : undefined}
          className="shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-chocolate-600 transition-colors hover:text-chocolate aria-[current=page]:bg-chocolate aria-[current=page]:text-crema"
        >
          {NOMBRE_PERIODO_PANEL[p]}
        </Link>
      ))}
    </nav>
  );
}
