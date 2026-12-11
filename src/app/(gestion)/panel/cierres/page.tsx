import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { listarTurnos } from "@/datos/cajas";
import { db } from "@/db";
import { cuadreDe } from "@/lib/cajas";
import { formatearDolares } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";
import { fechaHora, soloHora } from "./formato";

export const metadata = { title: "Cierres de caja" };

export default async function Cierres({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  await exigirPermiso("cierres:consultar");
  const pagina = Math.max(
    1,
    Math.floor(Number((await searchParams).pagina) || 1),
  );
  const { turnos, hayMas } = await listarTurnos(db, { pagina });
  return (
    <Escena>
      <section className="max-w-5xl">
        <div className="entrada mb-8">
          <h1 className="text-4xl">Cierres de caja</h1>
          <p className="mt-2 max-w-2xl text-chocolate-600">
            Cada vez que se abrió una caja: quién, cuánto debía haber, cuánto se
            contó y si cuadró.
          </p>
        </div>
        {turnos.length === 0 ? (
          <p className="entrada rounded-3xl bg-papel p-8 text-center text-chocolate-600 [--paso:1]">
            Todavía no se ha abierto ninguna caja.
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
                    href={`/panel/cierres/${t.id}`}
                    transitionTypes={AVANZAR}
                    aria-label={`${t.caja}, ${fechaHora.format(t.abiertoEn)}, ${estado}`}
                    className="tarjeta-viva grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-2xl bg-papel px-5 py-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:grid-cols-[8rem_1fr_auto_auto]"
                  >
                    <span className="font-semibold">{t.caja}</span>
                    <span className="text-sm text-chocolate-600 sm:order-none">
                      {fechaHora.format(t.abiertoEn)}
                      {t.cerradoEn && (
                        <>
                          {" "}
                          <Flecha className="text-chocolate-600/70" />{" "}
                          {soloHora.format(t.cerradoEn)}
                        </>
                      )}{" "}
                      · {t.abiertoPor}
                      {t.cerradoPor && t.cerradoPor !== t.abiertoPor
                        ? ` / ${t.cerradoPor}`
                        : ""}
                    </span>
                    <span className="text-right tabular-nums max-sm:col-start-2 max-sm:row-start-1">
                      {t.contadoCentavos !== null
                        ? formatearDolares(t.contadoCentavos)
                        : ""}
                    </span>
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
              <Link href={`/panel/cierres?pagina=${pagina - 1}`}>
                <Flecha direccion="izquierda" className="mr-1" />
                Más recientes
              </Link>
            ) : (
              <span />
            )}
            {hayMas && (
              <Link href={`/panel/cierres?pagina=${pagina + 1}`}>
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
