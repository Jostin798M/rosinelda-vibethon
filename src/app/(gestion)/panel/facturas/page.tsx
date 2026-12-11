import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR } from "@/components/movimiento/tipos";
import { claseCampo } from "@/components/ui/formulario";
import { listarFacturas, PERIODOS, type Periodo } from "@/datos/ventas";
import { db } from "@/db";
import {
  ESTADOS_FACTURA,
  type EstadoFactura,
  METODOS_PAGO,
  type MetodoPago,
} from "@/db/esquema";
import { formatearDolares } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";

export const metadata = { title: "Facturas" };

const NOMBRE_PERIODO: Record<Periodo, string> = {
  hoy: "Hoy",
  semana: "7 días",
  mes: "30 días",
  todas: "Todas",
};

const EN_PERIODO: Record<Periodo, string> = {
  hoy: "hoy",
  semana: "en los últimos 7 días",
  mes: "en los últimos 30 días",
  todas: "en total",
};

const FORMA_PAGO = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
} as const;

const hora = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

type Filtros = {
  texto: string;
  periodo: Periodo;
  pago: MetodoPago | null;
  estado: EstadoFactura | null;
  pagina?: number;
};

/** Parámetros de la URL para estos filtros (sin la página). */
function parametros(q: Omit<Filtros, "pagina">) {
  const p = new URLSearchParams();
  if (q.texto) p.set("q", q.texto);
  if (q.periodo !== "hoy") p.set("periodo", q.periodo);
  if (q.pago) p.set("pago", q.pago);
  if (q.estado) p.set("estado", q.estado);
  return p;
}

/** Arma el enlace conservando lo demás que ya estaba elegido. */
function enlace(q: Filtros) {
  const p = parametros(q);
  if (q.pagina && q.pagina > 1) p.set("pagina", String(q.pagina));
  const s = p.toString();
  return s ? `/panel/facturas?${s}` : "/panel/facturas";
}

const NOMBRE_ESTADO: Record<EstadoFactura, string> = {
  emitida: "Vigentes",
  anulada: "Anuladas",
};

const claseChip =
  "shrink-0 rounded-full bg-papel px-4 py-2 text-sm font-semibold text-chocolate-600 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] transition-colors hover:text-chocolate aria-[current=page]:bg-chocolate aria-[current=page]:text-crema";

/** Una fila de opciones que se excluyen (con «Todas» o «Todos»). */
function GrupoFiltro<T extends string>({
  etiqueta,
  todos,
  opciones,
  actual,
  href,
}: {
  etiqueta: string;
  todos: string;
  opciones: readonly { valor: T; texto: string }[];
  actual: T | null;
  href: (v: T | null) => string;
}) {
  return (
    <nav
      aria-label={etiqueta}
      className="flex items-center gap-1 sin-barra overflow-x-auto"
    >
      <span className="mr-1 shrink-0 text-sm text-chocolate-600">
        {etiqueta}
      </span>
      <Link
        href={href(null)}
        aria-current={actual === null ? "page" : undefined}
        className={claseChip}
      >
        {todos}
      </Link>
      {opciones.map((o) => (
        <Link
          key={o.valor}
          href={href(o.valor)}
          aria-current={actual === o.valor ? "page" : undefined}
          className={claseChip}
        >
          {o.texto}
        </Link>
      ))}
    </nav>
  );
}

export default async function Facturas({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    periodo?: string;
    pagina?: string;
    pago?: string;
    estado?: string;
  }>;
}) {
  await exigirPermiso("factura:consultar");
  const q = await searchParams;
  const texto = (q.q ?? "").slice(0, 60);
  const periodo = PERIODOS.find((p) => p === q.periodo) ?? "hoy";
  const pagina = Math.max(1, Math.floor(Number(q.pagina) || 1));
  const pago = METODOS_PAGO.find((m) => m === q.pago) ?? null;
  const estado = ESTADOS_FACTURA.find((e) => e === q.estado) ?? null;
  const filtros = { texto, periodo, pago, estado };
  const { filas, hayMas, resumen } = await listarFacturas(db, {
    texto,
    periodo,
    pagina,
    formaPago: pago ?? undefined,
    estado: estado ?? undefined,
  });
  const exportar = `/panel/facturas/exportar?${parametros(filtros)}`;

  return (
    <Escena>
      <section className="max-w-4xl">
        <div className="entrada mb-6">
          <h1 className="text-4xl">Facturas</h1>
          <p className="mt-2 text-chocolate-600">
            Todo lo que se cobró, de lo más nuevo a lo más antiguo. Toca una
            para verla, imprimirla o anularla.
          </p>
        </div>

        {/* Resumen del periodo */}
        <dl className="entrada mb-6 grid grid-cols-2 gap-3 [--paso:1] sm:max-w-md">
          <div className="rounded-3xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
            <dt className="text-sm text-chocolate-600">
              {pago
                ? `${FORMA_PAGO[pago]}, ${EN_PERIODO[periodo]}`
                : `Vendido ${EN_PERIODO[periodo]}`}
            </dt>
            <dd className="font-titulo text-3xl tabular-nums">
              {formatearDolares(resumen.totalCentavos)}
            </dd>
          </div>
          <div className="rounded-3xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]">
            <dt className="text-sm text-chocolate-600">Facturas vigentes</dt>
            <dd className="font-titulo text-3xl tabular-nums">
              {resumen.cantidad}
            </dd>
          </div>
        </dl>

        {/* Filtros */}
        <div className="entrada mb-5 flex flex-col gap-3 [--paso:2] sm:flex-row sm:items-center">
          <form action="/panel/facturas" className="flex-1">
            {periodo !== "hoy" && (
              <input type="hidden" name="periodo" value={periodo} />
            )}
            {pago && <input type="hidden" name="pago" value={pago} />}
            {estado && <input type="hidden" name="estado" value={estado} />}
            <label htmlFor="buscar-factura" className="sr-only">
              Buscar factura
            </label>
            <input
              id="buscar-factura"
              name="q"
              type="search"
              defaultValue={texto}
              placeholder="Número, cliente o cédula…"
              className={claseCampo}
            />
          </form>
          <nav
            aria-label="Periodo"
            className="flex gap-1 sin-barra overflow-x-auto"
          >
            {PERIODOS.map((p) => (
              <Link
                key={p}
                href={enlace({ ...filtros, periodo: p })}
                aria-current={p === periodo ? "page" : undefined}
                className="shrink-0 rounded-full bg-papel px-4 py-2 text-sm font-semibold text-chocolate-600 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] transition-colors hover:text-chocolate aria-[current=page]:bg-chocolate aria-[current=page]:text-crema"
              >
                {NOMBRE_PERIODO[p]}
              </Link>
            ))}
          </nav>
        </div>
        <div className="entrada mb-5 flex flex-col gap-2 [--paso:2] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-5">
            <GrupoFiltro
              etiqueta="Pago"
              todos="Todos"
              opciones={METODOS_PAGO.map((m) => ({
                valor: m,
                texto: FORMA_PAGO[m],
              }))}
              actual={pago}
              href={(v) => enlace({ ...filtros, pago: v })}
            />
            <GrupoFiltro
              etiqueta="Estado"
              todos="Todas"
              opciones={ESTADOS_FACTURA.map((e) => ({
                valor: e,
                texto: NOMBRE_ESTADO[e],
              }))}
              actual={estado}
              href={(v) => enlace({ ...filtros, estado: v })}
            />
          </div>
          {filas.length > 0 && (
            <a
              href={exportar}
              download
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-chocolate/20 px-5 text-sm font-semibold transition-colors hover:border-chocolate lg:self-auto"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 3v10m0 0-4-4m4 4 4-4M4 16h12" />
              </svg>
              Exportar a Excel
            </a>
          )}
        </div>

        {filas.length === 0 ? (
          <p className="entrada rounded-3xl bg-papel p-8 text-center text-chocolate-600 [--paso:3]">
            {texto
              ? `Ninguna factura coincide con «${texto}».`
              : pago || estado
                ? `No hay facturas${periodo === "todas" ? "" : ` ${EN_PERIODO[periodo]}`} con esos filtros.`
                : `No hay facturas ${EN_PERIODO[periodo]}.`}
          </p>
        ) : (
          <ul className="entrada space-y-2 [--paso:3]">
            {filas.map((f) => {
              const anulada = f.estado === "anulada";
              return (
                <li key={f.id}>
                  <Link
                    href={`/panel/facturas/${f.id}`}
                    transitionTypes={AVANZAR}
                    aria-label={`Factura ${f.numeroCompleto}, ${f.clienteNombre}, ${formatearDolares(f.totalCentavos)}${anulada ? ", anulada" : ""}`}
                    className="tarjeta-viva grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-2xl bg-papel px-4 py-3.5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:grid-cols-[11rem_1fr_auto_auto] sm:px-5"
                  >
                    <span className="font-mono text-sm text-chocolate-600 tabular-nums sm:row-start-1">
                      {f.numeroCompleto}
                    </span>
                    <span className="col-start-1 min-w-0 sm:col-start-2 sm:row-start-1">
                      <span className="block truncate font-semibold">
                        {f.clienteNombre}
                      </span>
                      <span className="block text-sm text-chocolate-600">
                        {hora.format(f.emitidaEn)} · {f.atendio}
                        {f.caja ? ` · ${f.caja}` : ""}
                      </span>
                    </span>
                    <span className="hidden rounded-full bg-crema-300/60 px-3 py-1 text-xs font-semibold text-chocolate-600 sm:col-start-3 sm:row-start-1 sm:block">
                      {FORMA_PAGO[f.formaPago]}
                    </span>
                    <span className="col-start-2 row-span-2 row-start-1 text-right sm:col-start-4 sm:row-span-1">
                      <span
                        className={`block font-titulo text-xl tabular-nums ${anulada ? "text-chocolate-600 line-through" : ""}`}
                      >
                        {formatearDolares(f.totalCentavos)}
                      </span>
                      {anulada && (
                        <span className="block text-xs font-semibold text-fucsia-700">
                          Anulada
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {(pagina > 1 || hayMas) && (
          <nav aria-label="Páginas" className="mt-6 flex justify-between gap-3">
            {pagina > 1 ? (
              <Link
                href={enlace({ ...filtros, pagina: pagina - 1 })}
                className="boton-suave"
              >
                Más nuevas
              </Link>
            ) : (
              <span />
            )}
            {hayMas && (
              <Link
                href={enlace({ ...filtros, pagina: pagina + 1 })}
                className="boton-suave"
              >
                Más antiguas
              </Link>
            )}
          </nav>
        )}
      </section>
    </Escena>
  );
}
