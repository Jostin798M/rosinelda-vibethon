import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import {
  ESTADOS_CIERRE,
  type EstadoCierre,
  listarTurnos,
  opcionesDeCierres,
} from "@/datos/cajas";
import { db } from "@/db";
import { cuadreDe } from "@/lib/cajas";
import { formatearDolares } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";
import { FiltrosCierres } from "./filtros-cierres";
import { fechaHora, filtrosDeCierres, soloHora } from "./formato";
import { IconoCierre } from "./icono-cierre";

export const metadata = { title: "Cierres de caja" };

type Parametros = {
  pagina?: string;
  caja?: string;
  persona?: string;
  estado?: string;
  desde?: string;
  hasta?: string;
};

/** Un día (AAAA-MM-DD) a la medianoche de Ecuador (UTC−5). */
const diaEcuador = (dia: string | undefined, masDias = 0) => {
  if (!dia || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return undefined;
  const d = new Date(`${dia}T00:00:00-05:00`);
  if (Number.isNaN(d.getTime())) return undefined;
  return new Date(d.getTime() + masDias * 86_400_000);
};

export default async function Cierres({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}) {
  await exigirPermiso("cierres:consultar");
  const sp = await searchParams;
  const pagina = Math.max(1, Math.floor(Number(sp.pagina) || 1));
  const estado = ESTADOS_CIERRE.includes(sp.estado as EstadoCierre)
    ? (sp.estado as EstadoCierre)
    : undefined;
  const filtros = {
    cajaId: Number(sp.caja) || undefined,
    usuarioId: sp.persona || undefined,
    estado,
    desde: diaEcuador(sp.desde),
    hasta: diaEcuador(sp.hasta, 1),
  };
  const hayFiltros = Object.values(filtros).some(Boolean);
  const filtrosTexto = filtrosDeCierres(sp);
  const [{ turnos, hayMas }, opciones] = await Promise.all([
    listarTurnos(db, { pagina, ...filtros }),
    opcionesDeCierres(db),
  ]);
  const aPagina = (n: number) => {
    const q = new URLSearchParams(
      Object.entries(sp).filter(([k, v]) => k !== "pagina" && v) as [
        string,
        string,
      ][],
    );
    if (n > 1) q.set("pagina", String(n));
    return `/panel/cierres?${q}`;
  };
  return (
    <Escena>
      <section className="max-w-5xl">
        <div className="entrada mb-8">
          <h1 className="text-4xl">Cierres de caja</h1>
          <p className="mt-2 max-w-2xl text-chocolate-600">
            Cada vez que se abrió una caja: quién la cerró, cuánto se contó y si
            cuadró. Los que no cuadraron esperan la revisión de administración.
          </p>
        </div>
        <div className="entrada mb-4 [--paso:1]">
          <FiltrosCierres {...opciones} />
        </div>
        {turnos.length === 0 ? (
          <p className="entrada rounded-3xl bg-papel p-8 text-center text-chocolate-600 [--paso:1]">
            {hayFiltros
              ? "Ningún cierre coincide con esos filtros."
              : "Todavía no se ha abierto ninguna caja."}
          </p>
        ) : (
          <ul className="entrada space-y-2 [--paso:1]">
            {turnos.map((t) => {
              const cuadre =
                t.diferenciaCentavos === null
                  ? null
                  : cuadreDe(t.diferenciaCentavos);
              const estado =
                cuadre === null
                  ? "Abierta"
                  : cuadre === "cuadra"
                    ? "Cuadró"
                    : `${cuadre === "sobra" ? "Sobraron" : "Faltaron"} ${formatearDolares(Math.abs(t.diferenciaCentavos ?? 0))}`;
              return (
                <li key={t.id}>
                  <Link
                    href={`/panel/cierres/${t.id}${filtrosTexto ? `?${new URLSearchParams({ volver: filtrosTexto })}` : ""}`}
                    transitionTypes={AVANZAR}
                    aria-label={`${t.caja}, ${t.cerradoPor ? `cerró ${t.cerradoPor}` : "sigue abierta"}, ${fechaHora.format(t.abiertoEn)}, ${estado}`}
                    className="tarjeta-viva grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 rounded-2xl bg-papel px-4 py-3.5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:px-5"
                  >
                    <IconoCierre
                      estado={
                        cuadre === null
                          ? "abierta"
                          : cuadre === "cuadra"
                            ? "cuadro"
                            : t.revision
                              ? cuadre === "sobra"
                                ? "sobro"
                                : "falto"
                              : "revisar"
                      }
                    />
                    <span className="min-w-0">
                      <span className="block text-lg">
                        {t.cerradoPor ? (
                          <>
                            <span className="text-chocolate-600">Cerró </span>
                            <span className="font-semibold">
                              {t.cerradoPor}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-chocolate-600">
                              La abrió{" "}
                            </span>
                            <span className="font-semibold">
                              {t.abiertoPor}
                            </span>
                          </>
                        )}
                        <span className="text-chocolate-600"> · {t.caja}</span>
                      </span>
                      <span className="block text-sm text-chocolate-600">
                        {fechaHora.format(t.abiertoEn)}
                        {t.cerradoEn && (
                          <>
                            {" "}
                            <Flecha className="text-chocolate-600/70" />{" "}
                            {soloHora.format(t.cerradoEn)}
                          </>
                        )}
                        {t.cerradoPor && t.cerradoPor !== t.abiertoPor
                          ? ` · la abrió ${t.abiertoPor}`
                          : ""}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      {t.contadoCentavos !== null && (
                        <span className="text-right tabular-nums">
                          {formatearDolares(t.esperadoCentavos ?? 0)}
                          {t.diferenciaCentavos ? (
                            <span className="text-sm text-chocolate-600">
                              {t.diferenciaCentavos > 0 ? " + " : " − "}
                              {formatearDolares(Math.abs(t.diferenciaCentavos))}
                            </span>
                          ) : null}
                        </span>
                      )}
                      <span className="flex flex-wrap justify-end gap-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-center text-xs font-semibold ${
                            cuadre === null
                              ? "bg-verde/15 text-verde"
                              : cuadre === "cuadra"
                                ? "bg-crema-300 text-chocolate-600"
                                : "bg-fucsia-50 text-fucsia-700"
                          }`}
                        >
                          {estado}
                        </span>
                        {cuadre !== null && cuadre !== "cuadra" && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              t.revision
                                ? "bg-crema-200 text-chocolate-600"
                                : "bg-amarillo text-chocolate"
                            }`}
                          >
                            {t.revision ? "Revisado" : "Por revisar"}
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {(pagina > 1 || hayMas) && (
          <nav
            aria-label="Páginas"
            className="mt-6 flex justify-between text-sm font-semibold"
          >
            {pagina > 1 ? (
              <Link href={aPagina(pagina - 1)}>
                <Flecha direccion="izquierda" className="mr-1" />
                Más recientes
              </Link>
            ) : (
              <span />
            )}
            {hayMas && (
              <Link href={aPagina(pagina + 1)}>
                Anteriores
                <Flecha className="ml-1" />
              </Link>
            )}
          </nav>
        )}
      </section>
    </Escena>
  );
}
