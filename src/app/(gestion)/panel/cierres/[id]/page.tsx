import Link from "next/link";
import { notFound } from "next/navigation";
import { Escena } from "@/components/movimiento/escena";
import { Flecha } from "@/components/ui/flecha";
import { ocupanteDe, resumenDeTurno, trasladosDeTurno } from "@/datos/cajas";
import { ErrorDeNegocio } from "@/datos/errores";
import { revisionDeCierre } from "@/datos/revision";
import { db } from "@/db";
import { cuadreDe, DENOMINACIONES } from "@/lib/cajas";
import { formatearDolares } from "@/lib/dinero";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { BotonImprimir } from "../../facturas/[id]/acciones-factura";
import { fechaHora, filtrosDeCierres, soloHora } from "../formato";
import { LiberarCaja } from "./liberar-caja";
import { RevisarDescuadre } from "./revisar-descuadre";

export const metadata = { title: "Cierre de caja" };

export default async function Cierre({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nuevo?: string; volver?: string }>;
}) {
  const { user } = await exigirPermiso("cierres:consultar");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  // Vuelve a la lista con los filtros con que se entró.
  const filtros = filtrosDeCierres(
    Object.fromEntries(new URLSearchParams((await searchParams).volver ?? "")),
  );
  const volver = `/panel/cierres${filtros ? `?${filtros}` : ""}`;
  const r = await resumenDeTurno(db, id).catch((e) => {
    if (e instanceof ErrorDeNegocio) notFound();
    throw e;
  });
  // Lo que hay en una caja abierta solo lo ve administración: quien
  // atiende cuenta a ciegas al cerrar.
  if (r.estado === "abierto" && !puede(user.role, "cierres:revisar"))
    return (
      <Escena>
        <section className="max-w-3xl space-y-6">
          <Link
            href={volver}
            className="entrada inline-block text-sm font-semibold text-chocolate-600 hover:text-fucsia-700"
          >
            <Flecha direccion="izquierda" className="mr-1" />
            Todos los cierres
          </Link>
          <p className="entrada rounded-3xl bg-papel p-8 text-center text-chocolate-600 [--paso:1]">
            {r.caja} sigue abierta. Lo que hay en ella solo lo ve
            administración; tú lo ves cuando la cierres.
          </p>
        </section>
      </Escena>
    );
  const [traslados, revision, ocupante] = await Promise.all([
    trasladosDeTurno(db, id),
    revisionDeCierre(db, id),
    r.estado === "abierto" ? ocupanteDe(db, id) : null,
  ]);
  const descuadre =
    r.estado === "cerrado" &&
    r.diferenciaCentavos !== null &&
    r.diferenciaCentavos !== 0
      ? r.diferenciaCentavos
      : null;
  const sp = await searchParams;
  const nuevo = sp.nuevo === "1";
  const cuadre =
    r.diferenciaCentavos === null ? null : cuadreDe(r.diferenciaCentavos);
  const fila = (t: string, v: number, signo = "") => (
    <div key={t} className="flex justify-between py-1">
      <dt className="text-chocolate-600">{t}</dt>
      <dd className="tabular-nums">
        {signo}
        {formatearDolares(v)}
      </dd>
    </div>
  );

  return (
    <Escena>
      <section className="max-w-3xl space-y-6">
        {nuevo ? (
          <output className="entrada flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-verde/10 p-5 print:hidden">
            <span className="font-semibold text-verde">
              {r.caja} quedó cerrada.
            </span>
            <span className="flex gap-2">
              <BotonImprimir />
              <Link
                href="/panel/caja"
                className="grid h-11 place-items-center rounded-full bg-chocolate px-5 text-sm font-semibold text-crema"
              >
                Volver a caja
              </Link>
            </span>
          </output>
        ) : (
          <div className="entrada flex items-center justify-between print:hidden">
            <Link
              href={volver}
              className="text-sm font-semibold text-chocolate-600 hover:text-fucsia-700"
            >
              <Flecha direccion="izquierda" className="mr-1" />
              Todos los cierres
            </Link>
            <BotonImprimir />
          </div>
        )}

        <article className="entrada space-y-6 rounded-3xl border border-chocolate/10 bg-papel p-6 [--paso:1] sm:p-8 print:rounded-none print:border-0 print:p-0">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-chocolate/10 pb-5">
            <div>
              <p className="text-sm text-chocolate-600">Cierre de caja</p>
              <h1 className="text-3xl">{r.caja}</h1>
            </div>
            <div className="sm:text-right">
              {r.cerradoEn ? (
                <p className="text-lg">
                  <span className="text-chocolate-600">Cerró </span>
                  <span className="font-semibold">{r.cerradoPor}</span>
                  <span className="text-chocolate-600">
                    {" "}
                    · {soloHora.format(r.cerradoEn)}
                  </span>
                </p>
              ) : (
                <p className="text-lg font-semibold text-verde">
                  Sigue abierta
                </p>
              )}
              <p className="text-sm text-chocolate-600">
                Abrió {r.abiertoPor} · {fechaHora.format(r.abiertoEn)}
              </p>
            </div>
          </header>

          {r.estado === "abierto" &&
            (ocupante ? (
              puede(user.role, "cierres:revisar") && (
                <LiberarCaja
                  turnoId={id}
                  caja={r.caja}
                  ocupante={ocupante.nombre}
                />
              )
            ) : (
              <p className="rounded-2xl bg-crema px-5 py-4 text-sm">
                <span className="font-semibold">Nadie está en esta caja.</span>{" "}
                Quien la elija en Caja puede seguir cobrando en ella o cerrarla.
              </p>
            ))}
          {cuadre !== null && (
            <div
              className={`rounded-2xl px-5 py-4 text-center ${
                cuadre === "cuadra"
                  ? "bg-verde/10 text-verde"
                  : "bg-fucsia-50 text-fucsia-700"
              }`}
            >
              <p className="text-lg font-semibold">
                {cuadre === "cuadra"
                  ? "Cuadró exacto"
                  : `${cuadre === "sobra" ? "Sobraron" : "Faltaron"} ${formatearDolares(Math.abs(r.diferenciaCentavos ?? 0))}`}
              </p>
              {cuadre !== "cuadra" && (
                <p className="mt-1 text-chocolate">
                  En la caja: <EnCaja r={r} />
                </p>
              )}
            </div>
          )}
          {r.nota && (
            <p className="rounded-2xl bg-crema px-5 py-3 text-sm">
              <span className="font-semibold">Nota: </span>
              {r.nota}
            </p>
          )}
          {descuadre !== null && revision.revision && (
            <div
              className={`rounded-2xl px-5 py-4 text-sm ${revision.revision === "aprobado" ? "bg-verde/10" : "bg-crema-200"}`}
            >
              <p className="font-semibold">
                {revision.revision === "aprobado"
                  ? descuadre < 0
                    ? `Con visto bueno: el local pone ${formatearDolares(-descuadre)}`
                    : "Con visto bueno: el sobrante quedó aceptado"
                  : "Sin visto bueno"}
                <span className="font-normal text-chocolate-600">
                  {" "}
                  · {revision.revisadoPor}
                  {revision.revisadoEn
                    ? `, ${fechaHora.format(revision.revisadoEn)}`
                    : ""}
                </span>
              </p>
              {revision.revision === "no_aprobado" &&
                revision.descuentos.map((d) => (
                  <p
                    key={d.usuarioId}
                    className="mt-1 flex justify-between gap-3"
                  >
                    <span>Se descuenta del sueldo de {d.nombre}</span>
                    <span className="font-semibold tabular-nums">
                      {formatearDolares(d.montoCentavos)}
                    </span>
                  </p>
                ))}
              {revision.revisionNota && (
                <p className="mt-2 text-chocolate-600">
                  «{revision.revisionNota}»
                </p>
              )}
            </div>
          )}
          {descuadre !== null &&
            !revision.revision &&
            !puede(user.role, "cierres:revisar") && (
              <p className="rounded-2xl bg-crema-200 px-5 py-3 text-sm">
                Administración debe revisar este cierre. Con visto bueno, lo que
                faltó lo pone el local; sin visto bueno, se descuenta a quien
                cerró la caja.
              </p>
            )}

          <div className="grid gap-8 sm:grid-cols-2">
            <section aria-labelledby="t-efectivo">
              <h2 id="t-efectivo" className="mb-2 font-titulo text-xl">
                Efectivo
              </h2>
              <dl className="text-sm">
                {fila("Fondo inicial", r.fondoCentavos)}
                {fila("Ventas en efectivo", r.efectivoCentavos)}
                {fila("Entradas", r.entradasCentavos)}
                {fila("Salidas", r.salidasCentavos, "−")}
                <div className="flex justify-between border-t border-chocolate/10 py-1 font-semibold">
                  <dt>Debía haber</dt>
                  <dd className="tabular-nums">
                    {formatearDolares(r.esperadoCentavos)}
                  </dd>
                </div>
                {r.contadoCentavos !== null && (
                  <div className="flex justify-between gap-3 py-1 font-semibold">
                    <dt>Se contó</dt>
                    <dd className="text-right">
                      <EnCaja r={r} />
                    </dd>
                  </div>
                )}
              </dl>
            </section>
            <section aria-labelledby="t-otros">
              <h2 id="t-otros" className="mb-2 font-titulo text-xl">
                Ventas
              </h2>
              <dl className="text-sm">
                <div className="flex justify-between py-1">
                  <dt className="text-chocolate-600">Ventas cobradas</dt>
                  <dd className="tabular-nums">{r.ventas}</dd>
                </div>
                {fila(`Tarjeta (${r.tarjetaVentas})`, r.tarjetaCentavos)}
                {fila(
                  `Transferencia (${r.transferenciaVentas})`,
                  r.transferenciaCentavos,
                )}
                {r.anuladas > 0 && (
                  <div className="flex justify-between py-1">
                    <dt className="text-chocolate-600">Anuladas</dt>
                    <dd className="tabular-nums">{r.anuladas}</dd>
                  </div>
                )}
              </dl>
            </section>
          </div>

          {(r.cajeros.length > 0 || r.cambios.length > 0) && (
            <section aria-labelledby="t-cajeros">
              <h2 id="t-cajeros" className="mb-2 font-titulo text-xl">
                Quién atendió
              </h2>
              {r.cajeros.length > 0 && (
                <dl className="text-sm">
                  {r.cajeros.map((c) => (
                    <div
                      key={c.nombre}
                      className="flex justify-between border-b border-chocolate/5 py-1.5"
                    >
                      <dt>{c.nombre}</dt>
                      <dd className="tabular-nums">
                        {c.ventas === 1 ? "1 venta" : `${c.ventas} ventas`} ·{" "}
                        {formatearDolares(c.totalCentavos)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {r.cambios.length > 0 && (
                <ul className="mt-3 text-sm text-chocolate-600">
                  {r.cambios.map((c) => (
                    <li key={`${c.id}-${c.entra}`} className="flex gap-3 py-1">
                      <span className="shrink-0 whitespace-nowrap tabular-nums">
                        {soloHora.format(c.creadoEn)}
                      </span>
                      <span>
                        {c.motivo === "intercambio"
                          ? `${c.nombre} ${c.entra ? "entra" : "sale"} por intercambio con ${c.con ?? "otro cajero"}`
                          : `${c.nombre} ${c.entra ? "entra a la caja" : "se pasa a otra caja"}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {traslados.length > 0 && (
            <section aria-labelledby="t-traslados">
              <h2 id="t-traslados" className="mb-2 font-titulo text-xl">
                El cajón cambió de caja
              </h2>
              <ul className="text-sm text-chocolate-600">
                {traslados.map((t) => (
                  <li key={t.id} className="flex gap-3 py-1">
                    <span className="shrink-0 whitespace-nowrap tabular-nums">
                      {soloHora.format(t.creadoEn)}
                    </span>
                    <span>
                      De {t.desde} a {t.hacia}
                      {t.intercambio ? ", intercambiando cajones" : ""} (lo hizo{" "}
                      {t.quien}). El dinero y las ventas se movieron con el
                      cajón.
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {r.conteo && Object.keys(r.conteo).length > 0 && (
            <section aria-labelledby="t-conteo">
              <h2 id="t-conteo" className="mb-2 font-titulo text-xl">
                Conteo
              </h2>
              <table className="w-full text-sm">
                <tbody>
                  {DENOMINACIONES.filter((d) => r.conteo?.[d.clave]).map(
                    (d) => (
                      <tr key={d.clave} className="border-b border-chocolate/5">
                        <td className="py-1.5">
                          {d.forma === "billete" ? "Billete" : "Moneda"} de{" "}
                          {d.nombre}
                        </td>
                        <td className="py-1.5 text-right tabular-nums">
                          × {r.conteo?.[d.clave]}
                        </td>
                        <td className="w-24 py-1.5 text-right tabular-nums">
                          {formatearDolares(
                            (r.conteo?.[d.clave] ?? 0) * d.valorCentavos,
                          )}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </section>
          )}

          {r.movimientos.length > 0 && (
            <section aria-labelledby="t-movimientos">
              <h2 id="t-movimientos" className="mb-2 font-titulo text-xl">
                Entradas y salidas
              </h2>
              <ul className="text-sm">
                {r.movimientos.map((m) => (
                  <li
                    key={m.id}
                    className="flex gap-3 border-b border-chocolate/5 py-1.5"
                  >
                    <span className="shrink-0 whitespace-nowrap text-chocolate-600 tabular-nums">
                      {soloHora.format(m.creadoEn)}
                    </span>
                    <span className="flex-1">
                      {m.motivo}{" "}
                      <span className="text-chocolate-600">· {m.usuario}</span>
                    </span>
                    <span className="tabular-nums">
                      {m.tipo === "entrada" ? "+" : "−"}
                      {formatearDolares(m.montoCentavos)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
        {descuadre !== null &&
          !revision.revision &&
          puede(user.role, "cierres:revisar") && (
            <div className="entrada [--paso:2]">
              <RevisarDescuadre
                turnoId={id}
                diferenciaCentavos={descuadre}
                cerradoPor={r.cerradoPor ?? "quien cerró"}
              />
            </div>
          )}
      </section>
    </Escena>
  );
}

/**
 * Lo que había en la caja, sin sumar el descuadre: lo que debía haber y,
 * aparte, lo que sobró o faltó («$20,00 + $5,00 de sobrante»).
 */
function EnCaja({
  r,
}: {
  r: { esperadoCentavos: number; diferenciaCentavos: number | null };
}) {
  const d = r.diferenciaCentavos ?? 0;
  return (
    <span className="tabular-nums">
      {formatearDolares(r.esperadoCentavos)}
      {d !== 0 && (
        <>
          {d > 0 ? " + " : " − "}
          {formatearDolares(Math.abs(d))}{" "}
          <span className="font-normal">
            de {d > 0 ? "sobrante" : "faltante"}
          </span>
        </>
      )}
    </span>
  );
}
