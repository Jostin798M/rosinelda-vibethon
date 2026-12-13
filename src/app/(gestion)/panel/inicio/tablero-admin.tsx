import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { datosDelTablero } from "@/datos/tablero";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";

type Datos = Awaited<ReturnType<typeof datosDelTablero>>;

/**
 * El tablero de administración, en el Inicio: como el de un auto. Lo
 * vendido hoy con su curva por hora, las cajas y las mesas en uso, lo que
 * más sale y las alertas que piden hacer algo. El detalle está en Informe.
 */
export async function TableroAdmin() {
  await connection();
  const t = await datosDelTablero(db);
  const sube = t.cambio !== null && t.cambio >= 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* Lo vendido: la medida principal, con su día hora por hora. */}
        <section
          aria-labelledby="vendido"
          className="entrada relative overflow-hidden rounded-[2rem] bg-fucsia-700 p-6 text-white [--paso:1] sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div>
              <h2 id="vendido" className="font-semibold text-white/85">
                Vendido hoy
              </h2>
              <p className="mt-1 font-titulo text-6xl tabular-nums sm:text-7xl">
                {formatearDolares(t.vendidoCentavos)}
              </p>
              <p className="mt-1 text-white/85">
                {t.ventas === 1 ? "1 venta" : `${t.ventas} ventas`}
              </p>
            </div>
            {t.cambio !== null && (
              <p className="inline-flex max-w-56 items-start gap-2 rounded-2xl bg-white/12 px-3 py-2 text-sm leading-snug font-semibold">
                <Flecha arriba={sube} />
                <span>
                  {sube ? `${t.cambio} % más` : `${Math.abs(t.cambio)} % menos`}{" "}
                  que {t.comparacion} a esta hora
                </span>
              </p>
            )}
          </div>
          <PorHora datos={t} />
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Medida
            paso={2}
            titulo="Cajas abiertas"
            cifra={`${t.cajas.abiertas.length}`}
            de={t.cajas.total}
            href="/panel/cierres"
          >
            {t.cajas.abiertas.length === 0 ? (
              <p className="text-chocolate-600">Ninguna caja abierta.</p>
            ) : (
              <ul className="space-y-1.5">
                {t.cajas.abiertas.slice(0, 3).map((c) => (
                  <li key={c.nombre} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full bg-verde"
                    />
                    <span className="truncate">
                      <span className="font-semibold">{c.nombre}</span>
                      <span className="text-chocolate-600">
                        {c.quien ? ` · ${c.quien}` : " · sin nadie"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Medida>

          <Medida
            paso={3}
            titulo="Mesas ocupadas"
            cifra={`${t.mesas.ocupadas}`}
            de={t.mesas.total}
            href="/panel/caja/mesas"
          >
            {/* Una mesa por círculo: llena = ocupada. */}
            <div className="flex flex-wrap gap-1.5" aria-hidden="true">
              {Array.from({ length: t.mesas.total }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: posiciones fijas.
                  key={i}
                  className={`size-5 rounded-full ${i < t.mesas.ocupadas ? "bg-fucsia-700" : "border-2 border-chocolate/20"}`}
                />
              ))}
            </div>
            <p className="mt-2 text-sm text-chocolate-600">
              {t.mesas.total - t.mesas.ocupadas} libres
            </p>
          </Medida>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section
          className="entrada rounded-[2rem] bg-papel p-6 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] [--paso:4]"
          aria-labelledby="alertas"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="alertas" className="text-2xl">
              Alertas
            </h2>
            {t.alertas.length > 0 && (
              <span className="text-sm text-chocolate-600">
                {t.alertas.length === 1
                  ? "1 cosa por revisar"
                  : `${t.alertas.length} cosas por revisar`}
              </span>
            )}
          </div>
          {t.alertas.length === 0 ? (
            <p className="mt-4 flex items-center gap-3 text-lg font-semibold text-verde">
              <Icono tipo="ok" />
              Todo en orden. No hay nada pendiente.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-chocolate/10">
              {t.alertas.slice(0, 4).map((a) => (
                <li
                  key={a.texto}
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-1 last:pb-0"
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
                    className="h-10 shrink-0 content-center rounded-full border border-chocolate/20 px-4 text-center text-sm font-semibold transition-colors hover:border-chocolate hover:bg-chocolate hover:text-crema max-sm:w-full"
                  >
                    {a.boton}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="entrada rounded-[2rem] bg-papel p-6 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] [--paso:5]"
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
                <li key={p.productoId} className="flex items-center gap-3">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-2xl bg-fucsia-50">
                    {p.imagenUrl && (
                      <Image
                        src={p.imagenUrl}
                        alt=""
                        fill
                        sizes="3rem"
                        className="object-cover"
                      />
                    )}
                    <span className="absolute bottom-0 left-0 grid size-5 place-items-center rounded-tr-lg bg-chocolate text-[0.7rem] font-bold text-crema">
                      {i + 1}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-semibold">{p.nombre}</span>
                      <span className="shrink-0 text-sm text-chocolate-600 tabular-nums">
                        {p.unidades} {p.unidades === 1 ? "vendido" : "vendidos"}
                      </span>
                    </span>
                    {/* Largo relativo al más vendido. */}
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-chocolate/10">
                      <span
                        className="block h-full rounded-full bg-fucsia-700"
                        style={{
                          width: `${(p.unidades / (t.top[0]?.unidades || 1)) * 100}%`,
                        }}
                      />
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
          <Link
            href="/panel/informe"
            className="mt-5 inline-block text-sm font-semibold text-fucsia-texto underline-offset-4 hover:underline"
          >
            Ver el informe completo
          </Link>
        </section>
      </div>
    </div>
  );
}

/**
 * Lo vendido cada hora: barras de hoy y, detrás, una raya con lo del
 * mismo día de la semana pasada. La hora actual va resaltada; las que no
 * llegan todavía, vacías. La tabla de abajo lo dice para lectores de
 * pantalla.
 */
function PorHora({ datos: t }: { datos: Datos }) {
  const max = Math.max(1, ...t.porHora.flatMap((h) => [h.hoy, h.antes]));
  return (
    <figure className="mt-6">
      <div
        aria-hidden="true"
        className="flex h-28 items-end gap-1 border-b border-white/30 sm:gap-1.5"
      >
        {t.porHora.map((h) => {
          const futura = h.hora > t.horaActual;
          const actual = h.hora === t.horaActual;
          return (
            <div
              key={h.hora}
              title={`${h.hora}:00 · hoy ${formatearDolares(h.hoy)} · ${t.comparacion} ${formatearDolares(h.antes)}`}
              className="relative flex h-full flex-1 items-end"
            >
              {h.antes > 0 && (
                <span
                  className="absolute inset-x-0 h-0.5 rounded-full bg-white/45"
                  style={{ bottom: `${(h.antes / max) * 100}%` }}
                />
              )}
              <span
                className={`block w-full rounded-t-md ${actual ? "bg-amarillo" : futura ? "" : "bg-white/85"}`}
                style={{
                  height:
                    futura || h.hoy === 0
                      ? 0
                      : `max(3px, ${(h.hoy / max) * 100}%)`,
                }}
              />
            </div>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className="mt-1.5 flex gap-1 text-[0.7rem] text-white/75 tabular-nums sm:gap-1.5"
      >
        {t.porHora.map((h) => (
          <span key={h.hora} className="flex-1 text-center">
            {h.hora % 3 === 0 ? h.hora : ""}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/85">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-white/85" />
          Hoy por hora
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-amarillo" />
          Esta hora
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full bg-white/60" />
          {t.comparacion[0]?.toUpperCase()}
          {t.comparacion.slice(1)}
        </span>
      </figcaption>
      <table className="sr-only">
        <caption>Ventas por hora</caption>
        <thead>
          <tr>
            <th scope="col">Hora</th>
            <th scope="col">Hoy</th>
            <th scope="col">{t.comparacion}</th>
          </tr>
        </thead>
        <tbody>
          {t.porHora.map((h) => (
            <tr key={h.hora}>
              <th scope="row">{h.hora}:00</th>
              <td>{formatearDolares(h.hoy)}</td>
              <td>{formatearDolares(h.antes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function Medida({
  titulo,
  cifra,
  de,
  href,
  paso,
  children,
}: {
  titulo: string;
  cifra: string;
  de: number;
  href: string;
  paso: number;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{ "--paso": paso } as React.CSSProperties}
      className="entrada flex flex-col rounded-[2rem] bg-papel p-5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-chocolate-600">{titulo}</h2>
        <Link
          href={href}
          className="text-sm font-semibold text-fucsia-texto underline-offset-4 hover:underline"
        >
          Ver
        </Link>
      </div>
      <p className="my-2 font-titulo tabular-nums">
        <span className="text-5xl">{cifra}</span>
        <span className="ml-1.5 text-2xl text-chocolate-600">de {de}</span>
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
      className={`mt-0.5 size-4 shrink-0 ${arriba ? "" : "rotate-180"}`}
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
        ? "bg-amarillo text-cacao"
        : "bg-verde text-crema";
  return (
    <span
      aria-hidden="true"
      className={`grid size-10 shrink-0 place-items-center rounded-2xl ${color}`}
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
