import Image from "next/image";
import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR } from "@/components/movimiento/tipos";
import { claseCampo } from "@/components/ui/formulario";
import {
  CLASES_MOVIMIENTO,
  type ClaseMovimiento,
  historialDeBodega,
  NOMBRE_MOTIVO,
} from "@/datos/inventario";
import { inicioDePeriodo, PERIODOS, type Periodo } from "@/datos/ventas";
import { db } from "@/db";
import { formatearCantidad } from "@/lib/cantidades";
import { exigirPermiso } from "@/lib/sesion";

export const metadata = { title: "Historial" };

const NOMBRE_PERIODO: Record<Periodo, string> = {
  hoy: "Hoy",
  semana: "7 días",
  mes: "30 días",
  todas: "Todo",
};

const NOMBRE_CLASE: Record<ClaseMovimiento, string> = {
  ingresos: "Ingresos",
  ventas: "Ventas",
  mermas: "Mermas",
  conteos: "Conteos",
};

const ZONA = "America/Guayaquil";
const dia = new Intl.DateTimeFormat("es-EC", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: ZONA,
});
const claveDia = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA });
const hora = new Intl.DateTimeFormat("es-EC", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: ZONA,
});

const claseChip =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-papel px-4 py-2 text-sm font-semibold text-chocolate-600 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] transition-colors hover:text-chocolate aria-[current=page]:bg-chocolate aria-[current=page]:text-crema";

type Filtros = {
  texto: string;
  periodo: Periodo;
  clase: ClaseMovimiento | null;
  pagina?: number;
};

function enlace(q: Filtros) {
  const p = new URLSearchParams();
  if (q.texto) p.set("q", q.texto);
  if (q.periodo !== "semana") p.set("periodo", q.periodo);
  if (q.clase) p.set("clase", q.clase);
  if (q.pagina && q.pagina > 1) p.set("pagina", String(q.pagina));
  const s = p.toString();
  return s ? `/panel/inventario/historial?${s}` : "/panel/inventario/historial";
}

/** «Hoy», «Ayer» o el día con su nombre. */
function nombreDelDia(fecha: Date) {
  const clave = claveDia.format(fecha);
  const ahora = Date.now();
  if (clave === claveDia.format(ahora)) return "Hoy";
  if (clave === claveDia.format(ahora - 86_400_000)) return "Ayer";
  const texto = dia.format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default async function HistorialBodega({
  searchParams,
}: PageProps<"/panel/inventario/historial">) {
  await exigirPermiso("insumos:consultar");
  const q = await searchParams;
  const uno = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  const texto = (uno(q.q) ?? "").trim().slice(0, 60);
  const periodo = PERIODOS.find((p) => p === uno(q.periodo)) ?? "semana";
  const clase = CLASES_MOVIMIENTO.find((c) => c === uno(q.clase)) ?? null;
  const pagina = Math.max(1, Math.floor(Number(uno(q.pagina)) || 1));
  const filtros = { texto, periodo, clase };

  const { filas, hayMas, cuenta } = await historialDeBodega(db, {
    clase: clase ?? undefined,
    texto,
    desde: inicioDePeriodo(periodo),
    pagina,
  });
  const total =
    cuenta.ingresos + cuenta.ventas + cuenta.mermas + cuenta.conteos;

  // Agrupa por día, en hora de Ecuador.
  const dias: { clave: string; nombre: string; filas: typeof filas }[] = [];
  for (const m of filas) {
    const clave = claveDia.format(m.creadoEn);
    const ultimo = dias.at(-1);
    if (ultimo?.clave === clave) ultimo.filas.push(m);
    else dias.push({ clave, nombre: nombreDelDia(m.creadoEn), filas: [m] });
  }

  return (
    <Escena>
      <div className="entrada mb-6">
        <h2 className="text-4xl">Historial</h2>
        <p className="mt-2 max-w-2xl text-chocolate-600">
          Todo lo que entró y salió de la bodega: lo que llegó, lo que se gastó
          en ventas, las mermas y los conteos. Toca un insumo para ver su
          detalle.
        </p>
      </div>

      <div className="entrada mb-4 flex flex-col gap-3 [--paso:1] sm:flex-row sm:items-center">
        <form action="/panel/inventario/historial" className="flex-1">
          {periodo !== "semana" && (
            <input type="hidden" name="periodo" value={periodo} />
          )}
          {clase && <input type="hidden" name="clase" value={clase} />}
          <label htmlFor="buscar-movimiento" className="sr-only">
            Buscar insumo
          </label>
          <input
            id="buscar-movimiento"
            name="q"
            type="search"
            defaultValue={texto}
            placeholder="Buscar insumo…"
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
              className={claseChip}
            >
              {NOMBRE_PERIODO[p]}
            </Link>
          ))}
        </nav>
      </div>

      <nav
        aria-label="Tipo de movimiento"
        className="entrada mb-6 flex gap-1 sin-barra overflow-x-auto [--paso:1]"
      >
        <Link
          href={enlace({ ...filtros, clase: null })}
          aria-current={clase === null ? "page" : undefined}
          className={claseChip}
        >
          Todo <span className="font-normal opacity-80">{total}</span>
        </Link>
        {CLASES_MOVIMIENTO.map((c) => (
          <Link
            key={c}
            href={enlace({ ...filtros, clase: c })}
            aria-current={clase === c ? "page" : undefined}
            className={claseChip}
          >
            {NOMBRE_CLASE[c]}{" "}
            <span className="font-normal opacity-80">{cuenta[c]}</span>
          </Link>
        ))}
      </nav>

      {dias.length === 0 ? (
        <p className="entrada rounded-3xl bg-papel p-8 text-center text-chocolate-600 [--paso:2]">
          {texto
            ? `No hay movimientos de «${texto}» en este periodo.`
            : "No hay movimientos en este periodo."}
        </p>
      ) : (
        <div className="entrada space-y-6 [--paso:2]">
          {dias.map((d) => (
            <section key={d.clave} aria-label={d.nombre}>
              <h3 className="mb-2 font-sans text-sm font-semibold text-chocolate-600">
                {d.nombre}
              </h3>
              <ol className="divide-y divide-chocolate/10 rounded-2xl border border-chocolate/10 bg-papel">
                {d.filas.map((m) => (
                  <li
                    key={m.id}
                    className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3"
                  >
                    <span className="grid size-11 place-items-center overflow-hidden rounded-xl bg-crema-300/70 font-titulo text-lg text-chocolate-700">
                      {m.imagenUrl ? (
                        <Image
                          src={m.imagenUrl}
                          alt=""
                          width={88}
                          height={88}
                          className="size-full object-cover"
                        />
                      ) : (
                        m.insumo.charAt(0)
                      )}
                    </span>
                    <span className="min-w-0">
                      {m.eliminado ? (
                        <span className="block truncate font-semibold">
                          {m.insumo}{" "}
                          <span className="font-normal text-chocolate-600">
                            (eliminado)
                          </span>
                        </span>
                      ) : (
                        <Link
                          href={`/panel/inventario/${m.insumoId}`}
                          transitionTypes={AVANZAR}
                          className="block truncate font-semibold underline-offset-4 hover:text-fucsia-texto hover:underline"
                        >
                          {m.insumo}
                        </Link>
                      )}
                      <span className="block text-sm text-chocolate-600">
                        <Etiqueta tipo={m.tipo} motivo={m.motivo} />
                        {" · "}
                        {hora.format(m.creadoEn)}
                        {m.usuario && ` · ${m.usuario}`}
                        {m.nota && ` · ${m.nota}`}
                      </span>
                    </span>
                    <span className="text-right tabular-nums">
                      <span
                        className={`block font-semibold ${m.cantidad > 0 ? "text-verde" : "text-fucsia-texto"}`}
                      >
                        {m.cantidad > 0 ? "+" : ""}
                        {formatearCantidad(m.cantidad, m.unidad)}
                      </span>
                      <span className="block text-xs text-chocolate-600">
                        quedó {formatearCantidad(m.stockResultante, m.unidad)}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {(pagina > 1 || hayMas) && (
        <nav aria-label="Páginas" className="mt-6 flex justify-between gap-3">
          {pagina > 1 ? (
            <Link
              href={enlace({ ...filtros, pagina: pagina - 1 })}
              className="boton-suave"
            >
              Más nuevos
            </Link>
          ) : (
            <span />
          )}
          {hayMas && (
            <Link
              href={enlace({ ...filtros, pagina: pagina + 1 })}
              className="boton-suave"
            >
              Más antiguos
            </Link>
          )}
        </nav>
      )}
    </Escena>
  );
}

function Etiqueta({
  tipo,
  motivo,
}: {
  tipo: "ingreso" | "venta" | "anulacion" | "ajuste";
  motivo: keyof typeof NOMBRE_MOTIVO | null;
}) {
  if (tipo === "ingreso") return "Ingreso";
  if (tipo === "venta") return "Venta";
  if (tipo === "anulacion") return "Devuelto por anulación";
  if (motivo === "conteo") return "Conteo físico";
  return `Merma · ${motivo ? NOMBRE_MOTIVO[motivo] : "sin motivo"}`;
}
