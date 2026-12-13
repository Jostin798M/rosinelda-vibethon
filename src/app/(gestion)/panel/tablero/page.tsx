import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { datosDelTablero } from "@/datos/tablero";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";
import { Refrescar } from "../inicio/refrescar";

export const metadata = { title: "Tablero" };

const hora = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

/**
 * Tablero de administración: como el de un auto. Tres medidas grandes
 * (lo vendido, las cajas, las mesas) y las alertas que piden hacer algo.
 * Cabe en una pantalla, sin bajar; se actualiza solo cada minuto.
 */
export default function PaginaTablero() {
  return (
    <Escena>
      <section className="max-w-7xl">
        <Suspense fallback={<div className="h-[80dvh]" />}>
          <Tablero />
        </Suspense>
      </section>
    </Escena>
  );
}

async function Tablero() {
  await exigirPermiso("analisis:ver");
  await connection();
  const t = await datosDelTablero(db);
  const ahora = new Date();
  const sube = t.cambio !== null && t.cambio >= 0;

  return (
    <div className="space-y-5">
      <Refrescar />
      <div className="entrada">
        <h1 className="text-4xl">Tablero</h1>
        <p className="mt-2 text-chocolate-600">
          Lo de este momento; se actualiza solo. Hoy a las {hora.format(ahora)}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
        {/* Lo vendido: la medida principal */}
        <Medida
          paso={1}
          titulo="Vendido hoy"
          grande={formatearDolares(t.vendidoCentavos)}
          oscura
        >
          <p className="text-crema/80">
            {t.ventas === 1 ? "1 venta" : `${t.ventas} ventas`}
          </p>
          {t.cambio !== null && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-crema/10 px-3 py-1.5 text-sm font-semibold">
              <Flecha arriba={sube} />
              {sube ? `${t.cambio} % más` : `${Math.abs(t.cambio)} % menos`} que{" "}
              {t.comparacion} a esta hora
            </p>
          )}
        </Medida>

        <Medida
          paso={2}
          titulo="Cajas abiertas"
          grande={`${t.cajas.abiertas.length} de ${t.cajas.total}`}
          href="/panel/cierres"
        >
          {t.cajas.abiertas.length === 0 ? (
            <p className="text-chocolate-600">Ninguna caja abierta.</p>
          ) : (
            <ul className="space-y-1 text-chocolate-600">
              {t.cajas.abiertas.slice(0, 3).map((c) => (
                <li key={c.nombre} className="truncate">
                  <span className="font-semibold text-chocolate">
                    {c.nombre}
                  </span>
                  {c.quien ? ` · ${c.quien}` : " · sin nadie"}
                </li>
              ))}
            </ul>
          )}
        </Medida>

        <Medida
          paso={3}
          titulo="Mesas ocupadas"
          grande={`${t.mesas.ocupadas} de ${t.mesas.total}`}
          href="/panel/caja/mesas"
        >
          {/* Una pastilla por mesa: llena = ocupada */}
          <div className="flex flex-wrap gap-1.5" aria-hidden="true">
            {Array.from({ length: t.mesas.total }, (_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: posiciones fijas.
                key={i}
                className={`h-3 w-6 rounded-full ${i < t.mesas.ocupadas ? "bg-fucsia-700" : "bg-crema-300"}`}
              />
            ))}
          </div>
          <p className="mt-2 text-chocolate-600">
            {t.mesas.total - t.mesas.ocupadas} libres
          </p>
        </Medida>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section
          className="entrada rounded-3xl bg-papel p-6 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] [--paso:4]"
          aria-labelledby="alertas"
        >
          <h2 id="alertas" className="text-2xl">
            Alertas
          </h2>
          {t.alertas.length === 0 ? (
            <p className="mt-4 flex items-center gap-3 text-lg font-semibold text-verde">
              <Icono tipo="ok" />
              Todo en orden. No hay nada pendiente.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {t.alertas.slice(0, 4).map((a) => (
                <li
                  key={a.texto}
                  className={`flex flex-wrap items-center gap-4 rounded-2xl p-4 ${a.nivel === "urgente" ? "bg-rojo/10" : "bg-amarillo/25"}`}
                >
                  <Icono tipo={a.nivel} />
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="font-semibold">
                      <span className="sr-only">
                        {a.nivel === "urgente" ? "Urgente: " : "Atención: "}
                      </span>
                      {a.texto}
                    </p>
                    <p className="truncate text-sm text-chocolate-600">
                      {a.detalle}
                    </p>
                  </div>
                  <Link
                    href={a.href}
                    className="h-11 shrink-0 content-center rounded-full bg-chocolate px-5 text-center text-sm font-semibold text-crema max-sm:w-full"
                  >
                    {a.boton}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="entrada rounded-3xl bg-papel p-6 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] [--paso:5]"
          aria-labelledby="sale"
        >
          <h2 id="sale" className="text-2xl">
            Lo que más sale hoy
          </h2>
          {t.top.length === 0 ? (
            <p className="mt-4 text-chocolate-600">Aún no hay ventas hoy.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {t.top.map((p, i) => (
                <li key={p.nombre} className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fucsia-50 font-semibold text-fucsia-700">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {p.nombre}
                  </span>
                  <span className="text-chocolate-600 tabular-nums">
                    {p.unidades}
                  </span>
                </li>
              ))}
            </ol>
          )}
          <Link
            href="/panel"
            className="mt-5 inline-block text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
          >
            Ver el informe completo
          </Link>
        </section>
      </div>
    </div>
  );
}

function Medida({
  titulo,
  grande,
  oscura = false,
  href,
  paso,
  children,
}: {
  titulo: string;
  grande: string;
  oscura?: boolean;
  href?: string;
  paso: number;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{ "--paso": paso } as React.CSSProperties}
      className={`entrada flex flex-col rounded-3xl p-6 ${oscura ? "bg-chocolate text-crema" : "bg-papel shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          className={`font-semibold ${oscura ? "text-crema/80" : "text-chocolate-600"}`}
        >
          {titulo}
        </h2>
        {href && (
          <Link
            href={href}
            className="text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
          >
            Ver
          </Link>
        )}
      </div>
      <p className="my-3 font-titulo text-5xl tabular-nums lg:text-6xl">
        {grande}
      </p>
      <div className="mt-auto">{children}</div>
    </section>
  );
}

function Flecha({ arriba }: { arriba: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={`size-4 ${arriba ? "" : "rotate-180"}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 16V4M5 9l5-5 5 5" />
    </svg>
  );
}

function Icono({ tipo }: { tipo: "urgente" | "atencion" | "ok" }) {
  const color =
    tipo === "urgente"
      ? "bg-rojo text-white"
      : tipo === "atencion"
        ? "bg-amarillo text-chocolate"
        : "bg-verde text-white";
  return (
    <span
      aria-hidden="true"
      className={`grid size-10 shrink-0 place-items-center rounded-full ${color}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {tipo === "ok" ? (
          <path d="m5 10 3.5 3.5L15 7" />
        ) : (
          <path d="M10 5v6M10 14.5v.5" />
        )}
      </svg>
    </span>
  );
}
