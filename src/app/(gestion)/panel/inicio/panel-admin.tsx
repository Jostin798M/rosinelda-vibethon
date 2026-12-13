import Link from "next/link";
import { Suspense } from "react";
import { type Columna, Columnas } from "@/components/graficos/columnas";
import {
  BarraDePartes,
  BarrasOrdenadas,
  ListaDeNiveles,
} from "@/components/graficos/partes";
import { Avatar } from "@/components/usuarios/avatar";
import { listarCajas, resumenDeTurno } from "@/datos/cajas";
import {
  cierresDescuadrados,
  insumosBajos,
  masVendidos,
  NOMBRE_PERIODO_PANEL,
  type PeriodoPanel,
  type PuntoSerie,
  rangoDePeriodo,
  saboresMasVendidos,
  totalesDeVentas,
  variacion,
  ventasPorCaja,
  ventasPorCajero,
  ventasPorDia,
  ventasPorHora,
} from "@/datos/resumen";
import { diferenciasDeCaja } from "@/datos/revision";
import { db } from "@/db";
import { formatearCantidad } from "@/lib/cantidades";
import { formatearDolares } from "@/lib/dinero";
import { EntradaAnalisis, EntradaAnalisisCargando } from "./entrada-analisis";
import {
  Bloque,
  Cambio,
  Cifra,
  COLOR_PAGO,
  ElegirPeriodo,
  EN_PERIODO,
  FORMA_PAGO,
} from "./piezas";

const hora = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});
const diaYHora = new Intl.DateTimeFormat("es-EC", {
  weekday: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

const ventasTexto = (n: number) => (n === 1 ? "1 venta" : `${n} ventas`);

/** Une la serie con la de comparación y la deja lista para el gráfico. */
function columnas(
  actual: PuntoSerie[],
  antes: PuntoSerie[],
  porHora: boolean,
): Columna[] {
  let lista = actual.map((p, i) => ({ p, a: antes[i] }));
  if (porHora) {
    // Solo las horas en que el local atiende (o hubo ventas).
    const conDatos = lista
      .map(({ p, a }, i) => (p.ventas > 0 || (a?.ventas ?? 0) > 0 ? i : -1))
      .filter((i) => i >= 0);
    const desde = Math.min(9, ...conDatos);
    const hasta = Math.max(19, ...conDatos);
    lista = lista.slice(desde, hasta + 1);
  }
  return lista.map(({ p, a }) => ({
    etiqueta: porHora
      ? `De ${p.etiqueta} a ${Number(p.clave) + 1}:00`
      : p.etiqueta,
    eje: porHora ? `${p.clave}h` : p.etiqueta,
    valor: p.totalCentavos,
    texto: formatearDolares(p.totalCentavos),
    detalle: ventasTexto(p.ventas),
    antes: a?.totalCentavos,
    antesTexto: a ? formatearDolares(a.totalCentavos) : undefined,
  }));
}

export async function PanelAdmin({ periodo }: { periodo: PeriodoPanel }) {
  const rango = rangoDePeriodo(periodo);
  const porHora = rango.dias === 1;
  const serie = porHora ? ventasPorHora : ventasPorDia;
  // Para la tendencia de la tarjeta principal y los cierres: 7 días.
  const semana = rangoDePeriodo("semana");
  const ultimosCierres = rango.dias >= 7 ? rango.actual : semana.actual;

  const [
    tot,
    totAntes,
    puntos,
    puntosAntes,
    tendencia,
    top,
    sabores,
    cajeros,
    porCaja,
    bajos,
    cajas,
    descuadres,
    diferencias,
  ] = await Promise.all([
    totalesDeVentas(db, rango.actual),
    totalesDeVentas(db, rango.anterior),
    serie(db, rango.actual),
    serie(db, rango.anterior),
    ventasPorDia(db, semana.actual),
    masVendidos(db, rango.actual),
    saboresMasVendidos(db, rango.actual),
    ventasPorCajero(db, rango.actual),
    ventasPorCaja(db, rango.actual),
    insumosBajos(db),
    listarCajas(db, { soloActivas: true }),
    cierresDescuadrados(db, ultimosCierres, 8),
    diferenciasDeCaja(db, ultimosCierres),
  ]);
  const abiertas = await Promise.all(
    cajas
      .filter((c) => c.turno)
      .map(async (c) => ({
        ...c,
        resumen: c.turno ? await resumenDeTurno(db, c.turno.id) : null,
      })),
  );
  const porRevisar = descuadres.filter((d) => d.revision === null);
  const sinNadie = abiertas.filter((c) => !c.ocupante);
  const urgentes = bajos.total + diferencias.pendientes + sinNadie.length;
  const maxTendencia = Math.max(...tendencia.map((d) => d.totalCentavos), 1);
  const nombreAntes = {
    hoy: "Semana pasada",
    ayer: "Semana anterior",
    semana: "7 días anteriores",
    mes: "Mes pasado",
  }[periodo];

  return (
    <div className="space-y-10">
      <Seccion
        id="ventas"
        titulo="Cómo van las ventas"
        detalle="Elige el periodo: las cifras y gráficos de esta parte cambian con él."
        paso={3}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <ElegirPeriodo actual={periodo} />
          <a
            href={`/panel/resumen/exportar?periodo=${periodo}`}
            download
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-chocolate/20 bg-papel px-5 text-sm font-semibold transition-colors hover:border-chocolate sm:self-auto"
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
            Descargar en Excel
          </a>
        </div>

        {/* Cifras del periodo */}
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <Cifra
            nombre={`Vendido ${EN_PERIODO[periodo]}`}
            valor={formatearDolares(tot.totalCentavos)}
            grande
            contexto={
              <Cambio
                porcentaje={variacion(
                  tot.totalCentavos,
                  totAntes.totalCentavos,
                )}
                frente={rango.comparacion}
              />
            }
          >
            {/* Tendencia de la semana, con el día del periodo resaltado. */}
            {porHora && (
              <dd className="mt-4">
                <span className="sr-only">
                  Últimos 7 días:{" "}
                  {tendencia
                    .map(
                      (d) =>
                        `${d.etiqueta} ${formatearDolares(d.totalCentavos)}`,
                    )
                    .join(", ")}
                </span>
                <span
                  aria-hidden="true"
                  className="flex h-10 items-end gap-1.5"
                >
                  {tendencia.map((d, i) => (
                    <span
                      key={d.clave}
                      title={`${d.etiqueta}: ${formatearDolares(d.totalCentavos)}`}
                      className={`flex-1 rounded-t-[3px] ${i === tendencia.length - (periodo === "ayer" ? 2 : 1) ? "bg-serie-1" : "bg-serie-1/30"}`}
                      style={{
                        height: `${Math.max((d.totalCentavos / maxTendencia) * 100, 4)}%`,
                      }}
                    />
                  ))}
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1 flex justify-between text-[0.7rem] text-chocolate-600"
                >
                  <span>{tendencia[0]?.etiqueta}</span>
                  <span>Hoy</span>
                </span>
              </dd>
            )}
          </Cifra>
          <Cifra
            nombre="Ventas"
            valor={String(tot.ventas)}
            contexto={`Ticket promedio ${formatearDolares(tot.ticketPromedioCentavos)}`}
          />
          <Cifra
            nombre="Anuladas"
            valor={String(tot.anuladas.ventas)}
            contexto={
              tot.anuladas.ventas > 0
                ? `${formatearDolares(tot.anuladas.totalCentavos)} que no cuentan`
                : "Ninguna"
            }
          />
          <Cifra
            nombre="Promociones y descuentos"
            valor={formatearDolares(
              tot.ahorroPromocionesCentavos + tot.descuentosCentavos,
            )}
            contexto={`Lo que se dejó de cobrar ${EN_PERIODO[periodo]}`}
          />
        </dl>

        <Bloque
          nivel={3}
          titulo="Por caja"
          ayuda={`Lo que vendió cada caja ${EN_PERIODO[periodo]}.`}
        >
          {porCaja.length === 0 ? (
            <p className="py-4 text-center text-sm text-chocolate-600">
              Ninguna caja vendió {EN_PERIODO[periodo]}.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {porCaja.map((c) => {
                const parte = Math.round(
                  (c.totalCentavos / Math.max(tot.totalCentavos, 1)) * 100,
                );
                const abierta = abiertas.find((a) => a.id === c.cajaId);
                return (
                  <li
                    key={c.cajaId ?? "sin-caja"}
                    className="rounded-2xl bg-crema-200/70 p-4"
                  >
                    <p className="flex items-center gap-2 font-semibold">
                      {abierta && (
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-full bg-verde"
                        />
                      )}
                      {c.nombre}
                    </p>
                    <p className="mt-1 font-titulo text-3xl tabular-nums">
                      {formatearDolares(c.totalCentavos)}
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-chocolate/10">
                      <span
                        className="block h-full rounded-full bg-fucsia-700"
                        style={{ width: `${parte}%` }}
                      />
                    </div>
                    <p className="mt-2 text-sm text-chocolate-600">
                      {ventasTexto(c.ventas)} · {parte} % del total
                      {abierta
                        ? ` · abierta${abierta.ocupante ? `, ${abierta.ocupante.nombre}` : ""}`
                        : ""}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Bloque>

        <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
          <Bloque
            nivel={3}
            titulo={porHora ? "Ventas por hora" : "Ventas por día"}
            ayuda={
              porHora
                ? "Para ver las horas de más movimiento. La raya es el mismo día de la semana pasada."
                : `Cada día del periodo. La raya es ${rango.comparacion}.`
            }
          >
            {tot.ventas === 0 && totAntes.ventas === 0 ? (
              <p className="py-16 text-center text-sm text-chocolate-600">
                Todavía no hay ventas {EN_PERIODO[periodo]}.
              </p>
            ) : (
              <Columnas
                titulo={NOMBRE_PERIODO_PANEL[periodo]}
                nombreAntes={nombreAntes}
                columnas={columnas(puntos, puntosAntes, porHora)}
              />
            )}
          </Bloque>
          <Bloque
            nivel={3}
            titulo="Forma de pago"
            ayuda={`Cómo pagaron ${EN_PERIODO[periodo]}.`}
            accion={{ href: "/panel/facturas", texto: "Ver facturas" }}
          >
            <BarraDePartes
              titulo="Forma de pago"
              partes={tot.porMetodo.map((m) => ({
                nombre: FORMA_PAGO[m.metodo],
                valor: m.totalCentavos,
                texto: formatearDolares(m.totalCentavos),
                detalle: ventasTexto(m.ventas),
                color: COLOR_PAGO[m.metodo],
              }))}
            />
          </Bloque>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Bloque
            nivel={3}
            titulo="Lo más vendido"
            ayuda={`Por unidades, ${EN_PERIODO[periodo]}.`}
            accion={{ href: "/panel/inventario", texto: "Ver productos" }}
          >
            <BarrasOrdenadas
              titulo="Lo más vendido"
              vacio={`Todavía no se vendió nada ${EN_PERIODO[periodo]}.`}
              filas={top.map((p) => ({
                clave: p.productoId,
                nombre: p.nombre,
                detalle: formatearDolares(p.totalCentavos),
                valor: p.unidades,
                texto: `${p.unidades} u.`,
              }))}
            />
          </Bloque>
          <Bloque
            nivel={3}
            titulo="Sabores más pedidos"
            ayuda={`Helado servido por sabor ${EN_PERIODO[periodo]}, en bolas y copas. El primero de la semana sale en el sitio como «Helado del día».`}
          >
            <BarrasOrdenadas
              titulo="Sabores más pedidos"
              vacio={`Todavía no salió helado ${EN_PERIODO[periodo]}.`}
              filas={sabores.map((x) => ({
                clave: x.insumoId,
                nombre: x.sabor,
                detalle: `${x.ventas} ${x.ventas === 1 ? "pedido" : "pedidos"}`,
                valor: x.gramos,
                texto: formatearCantidad(x.gramos, "g"),
              }))}
            />
          </Bloque>
          <Bloque
            nivel={3}
            titulo="Por cajero"
            ayuda={`Lo que cobró cada persona ${EN_PERIODO[periodo]}.`}
          >
            {cajeros.length === 0 ? (
              <p className="py-6 text-center text-sm text-chocolate-600">
                Nadie ha cobrado {EN_PERIODO[periodo]}.
              </p>
            ) : (
              <ul className="divide-y divide-chocolate/10">
                {cajeros.map((c) => (
                  <li
                    key={c.usuarioId}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <Avatar
                      avatar={c.avatar}
                      nombre={c.nombre}
                      className="size-10"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {c.nombre}
                      </span>
                      <span className="text-sm text-chocolate-600">
                        {ventasTexto(c.ventas)} ·{" "}
                        {Math.round(
                          (c.totalCentavos / Math.max(tot.totalCentavos, 1)) *
                            100,
                        )}{" "}
                        % del total
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatearDolares(c.totalCentavos)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Bloque>
        </div>
      </Seccion>

      <Seccion
        id="cuadre"
        titulo="Cuadre de caja"
        detalle={`Lo que sobró o faltó al cerrar las cajas (${rango.dias >= 7 ? EN_PERIODO[periodo] : "últimos 7 días"}), quién lo pone y a quién se le descuenta.`}
        paso={5}
      >
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(
            [
              [
                "Sobró en total",
                diferencias.sobranteCentavos,
                "Aparte de la caja, no se suma a las ventas.",
              ],
              [
                "Faltó en total",
                diferencias.faltanteCentavos,
                [
                  diferencias.localCentavos > 0 &&
                    `${formatearDolares(diferencias.localCentavos)} lo pone el local`,
                  diferencias.descontadoCentavos > 0 &&
                    `${formatearDolares(diferencias.descontadoCentavos)} del sueldo`,
                  diferencias.porRevisarCentavos > 0 &&
                    `${formatearDolares(diferencias.porRevisarCentavos)} por revisar`,
                ]
                  .filter(Boolean)
                  .join(" + ") || "En ningún cierre faltó.",
              ],
              [
                "Lo pone el local",
                diferencias.localCentavos,
                "De sus ganancias: faltantes con visto bueno.",
              ],
              [
                "A descontar del sueldo",
                diferencias.descontadoCentavos,
                "Faltantes sin visto bueno, a quien cerró.",
              ],
            ] as const
          ).map(([titulo, centavos, ayuda]) => (
            <div
              key={titulo}
              className="rounded-2xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
            >
              <dt className="text-sm font-semibold">{titulo}</dt>
              <dd className="font-titulo text-3xl tabular-nums">
                {formatearDolares(centavos)}
              </dd>
              <dd className="mt-1 text-xs text-chocolate-600">{ayuda}</dd>
            </div>
          ))}
        </dl>
        {diferencias.pendientes > 0 && (
          <p className="text-sm">
            <Link
              href="/panel/cierres?estado=por_revisar"
              className="font-semibold text-fucsia-700 hover:underline"
            >
              {diferencias.pendientes === 1
                ? "1 cierre espera tu revisión"
                : `${diferencias.pendientes} cierres esperan tu revisión`}
            </Link>
          </p>
        )}
        <div className="grid gap-6 lg:grid-cols-3">
          <HistorialDiferencias
            titulo="Cierres en los que faltó"
            vacio="En ningún cierre faltó dinero."
            href="/panel/cierres?estado=falto"
            filas={diferencias.historial.filter(
              (h) => h.diferenciaCentavos < 0,
            )}
          />
          <HistorialDiferencias
            titulo="Cierres en los que sobró"
            vacio="En ningún cierre sobró dinero."
            href="/panel/cierres?estado=sobro"
            filas={diferencias.historial.filter(
              (h) => h.diferenciaCentavos > 0,
            )}
          />
          <Bloque
            nivel={3}
            titulo="A descontar del sueldo"
            ayuda="Por cajero: lo que faltó en los cierres que hizo y no tuvieron visto bueno."
          >
            {diferencias.descuentos.length === 0 ? (
              <p className="text-sm text-chocolate-600">A nadie.</p>
            ) : (
              <ul className="divide-y divide-chocolate/10">
                {diferencias.descuentos.map((d) => (
                  <li
                    key={d.usuarioId}
                    className="flex items-baseline justify-between gap-3 py-2.5"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold">{d.nombre}</span>
                      <span className="block text-xs text-chocolate-600">
                        {d.cierres === 1 ? "1 cierre" : `${d.cierres} cierres`}
                      </span>
                    </span>
                    <span className="font-titulo text-xl tabular-nums">
                      {formatearDolares(d.totalCentavos)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Bloque>
        </div>
      </Seccion>
      <Seccion
        id="urgente"
        titulo="Pendientes"
        detalle={
          urgentes === 0
            ? "Nada pendiente: la bodega está sobre sus mínimos, los cierres están revisados y ninguna caja quedó sola."
            : `${urgentes} ${urgentes === 1 ? "cosa por resolver" : "cosas por resolver"}: bodega, cierres y cajas abiertas.`
        }
        paso={7}
      >
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Bloque
            nivel={3}
            titulo="Por reponer"
            ayuda={
              bajos.total === 0
                ? "Materia prima en o bajo su mínimo."
                : `${bajos.total} ${bajos.total === 1 ? "insumo está" : "insumos están"} en o bajo su mínimo.`
            }
            accion={{
              href: "/panel/inventario/materia-prima",
              texto: "Ir a bodega",
            }}
          >
            {bajos.insumos.length === 0 ? (
              <p className="py-6 text-center text-sm text-chocolate-600">
                Todo sobre su mínimo. Nada que reponer.
              </p>
            ) : (
              <ListaDeNiveles
                niveles={bajos.insumos.map((i) => ({
                  clave: i.id,
                  nombre: i.nombre,
                  proporcion: i.minimo > 0 ? i.stock / i.minimo : 0,
                  estado: i.agotado ? "agotado" : "bajo",
                  texto: `Quedan ${formatearCantidad(i.stock, i.unidad)} · mínimo ${formatearCantidad(i.minimo, i.unidad)}`,
                }))}
              />
            )}
          </Bloque>
          <Bloque
            nivel={3}
            titulo="Cierres por revisar"
            ayuda={
              diferencias.pendientes === 0
                ? "Cierres que no cuadraron y esperan tu revisión."
                : `${diferencias.pendientes === 1 ? "1 cierre no cuadró y espera" : `${diferencias.pendientes} cierres no cuadraron y esperan`} tu revisión.`
            }
            accion={{ href: "/panel/cierres", texto: "Ver cierres" }}
          >
            {porRevisar.length === 0 ? (
              <p className="text-sm text-chocolate-600">Todo revisado.</p>
            ) : (
              <ul className="space-y-2">
                {porRevisar.map((d) => (
                  <li key={d.turnoId}>
                    <Link
                      href={`/panel/cierres/${d.turnoId}`}
                      className="flex items-center gap-3 rounded-2xl bg-fucsia-50 px-4 py-3 text-sm transition-colors hover:bg-fucsia-50/70"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">
                          {d.caja}:{" "}
                          {d.diferenciaCentavos < 0 ? "faltaron" : "sobraron"}{" "}
                          {formatearDolares(Math.abs(d.diferenciaCentavos))}
                        </span>
                        <span className="block truncate text-chocolate-600">
                          {d.cerradoEn ? diaYHora.format(d.cerradoEn) : ""} ·{" "}
                          {d.cerradoPor}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold text-fucsia-700">
                        Revisar
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Bloque>
          <Bloque
            nivel={3}
            titulo="Cajas"
            ayuda={
              sinNadie.length > 0
                ? `${sinNadie.length === 1 ? "Una quedó" : `${sinNadie.length} quedaron`} abierta${sinNadie.length === 1 ? "" : "s"} sin nadie: hay que cerrarla${sinNadie.length === 1 ? "" : "s"}.`
                : "Las que están abiertas ahora."
            }
            accion={{ href: "/panel/cierres", texto: "Ver cierres" }}
          >
            {abiertas.length === 0 ? (
              <p className="text-sm text-chocolate-600">
                No hay ninguna caja abierta ahora.
              </p>
            ) : (
              <ul className="space-y-2">
                {abiertas.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/panel/cierres/${c.turno?.id}`}
                      className="flex items-center gap-3 rounded-2xl bg-crema-200/70 px-4 py-3 transition-colors hover:bg-crema-200"
                    >
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full bg-verde"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{c.nombre}</span>
                        <span className="block text-sm text-chocolate-600">
                          {c.ocupante?.nombre ?? "Sin nadie, falta cerrarla"} ·
                          desde las{" "}
                          {c.turno ? hora.format(c.turno.abiertoEn) : ""}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block font-semibold tabular-nums">
                          {formatearDolares(c.resumen?.esperadoCentavos ?? 0)}
                        </span>
                        <span className="block text-xs text-chocolate-600">
                          en efectivo
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Bloque>
        </div>
        <Suspense fallback={<EntradaAnalisisCargando />}>
          <EntradaAnalisis />
        </Suspense>
      </Seccion>
    </div>
  );
}

/** Una parte del panel con su título; la primera es lo más urgente. */
function Seccion({
  id,
  titulo,
  detalle,
  paso,
  children,
}: {
  id: string;
  titulo: string;
  detalle: string;
  paso: number;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`seccion-${id}`}
      className="entrada space-y-5"
      style={{ "--paso": paso } as React.CSSProperties}
    >
      <header className="border-b border-chocolate/10 pb-3">
        <h2 id={`seccion-${id}`} className="text-2xl">
          {titulo}
        </h2>
        <p className="mt-0.5 text-sm text-chocolate-600">{detalle}</p>
      </header>
      {children}
    </section>
  );
}

type FilaDiferencia = Awaited<
  ReturnType<typeof diferenciasDeCaja>
>["historial"][number];

/** Historial de cierres que no cuadraron, con quién cerró y cómo quedó. */
function HistorialDiferencias({
  titulo,
  vacio,
  href,
  filas,
}: {
  titulo: string;
  vacio: string;
  href: string;
  filas: FilaDiferencia[];
}) {
  const total = filas.reduce((s, f) => s + Math.abs(f.diferenciaCentavos), 0);
  return (
    <Bloque
      nivel={3}
      titulo={titulo}
      ayuda={
        filas.length === 0
          ? undefined
          : `${filas.length === 1 ? "1 cierre" : `${filas.length} cierres`} · ${formatearDolares(total)}`
      }
    >
      {filas.length === 0 ? (
        <p className="text-sm text-chocolate-600">{vacio}</p>
      ) : (
        <>
          <ul className="divide-y divide-chocolate/10">
            {filas.slice(0, 6).map((f) => (
              <li key={f.turnoId}>
                <Link
                  href={`/panel/cierres/${f.turnoId}`}
                  className="group flex items-start justify-between gap-3 py-2.5 text-sm"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold group-hover:underline">
                      {f.cerradoPor}
                    </span>
                    <span className="block text-chocolate-600">
                      {f.caja} ·{" "}
                      {f.cerradoEn ? diaYHora.format(f.cerradoEn) : ""}
                    </span>
                    <span className="mt-0.5 block text-xs">{comoQuedo(f)}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {f.diferenciaCentavos < 0 ? "−" : "+"}
                    {formatearDolares(Math.abs(f.diferenciaCentavos))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {filas.length > 6 && (
            <Link
              href={href}
              className="mt-2 inline-block text-sm font-semibold text-fucsia-700 hover:underline"
            >
              Ver los {filas.length}
            </Link>
          )}
        </>
      )}
    </Bloque>
  );
}

function comoQuedo(f: FilaDiferencia) {
  if (f.revision === null)
    return <span className="font-semibold text-fucsia-700">Por revisar</span>;
  if (f.diferenciaCentavos > 0)
    return <span className="text-verde">Con visto bueno</span>;
  if (f.revision === "aprobado")
    return (
      <span className="text-chocolate-600">
        Con visto bueno: lo pone el local
      </span>
    );
  return (
    <span className="text-chocolate-600">
      Sin visto bueno: se descuenta a {f.cerradoPor}
    </span>
  );
}
