import Link from "next/link";
import { BarrasOrdenadas } from "@/components/graficos/partes";
import {
  type DiaPronostico,
  GraficoPronostico,
} from "@/components/graficos/pronostico";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { ListaFlotante } from "@/components/ui/lista-flotante";
import { type AnalisisDelNegocio, analisisDelNegocio } from "@/datos/analisis";
import { NOMBRE_MOTIVO } from "@/datos/inventario";
import { db } from "@/db";
import type { ClaseMenu } from "@/lib/analisis";
import { formatearCantidad } from "@/lib/cantidades";
import { formatearDolares } from "@/lib/dinero";
import { diaDeEcuador, diasHasta } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/sesion";
import { Bloque, Cifra } from "../inicio/piezas";

export const metadata = { title: "Análisis" };

const DIAS = 28;

const pct = (x: number | null) =>
  x === null ? "—" : `${Math.round(x * 100)} %`;

const diaCorto = new Intl.DateTimeFormat("es-EC", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});
const diaLargo = new Intl.DateTimeFormat("es-EC", {
  weekday: "long",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fechaCorta = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  timeZone: "America/Guayaquil",
});
const deDia = (d: string) => new Date(`${d}T12:00:00Z`);

function vence(expira: Date | null) {
  if (!expira) return "";
  const d = diasHasta(expira);
  if (d < 0) return `venció hace ${-d} ${d === -1 ? "día" : "días"}`;
  if (d === 0) return "vence hoy";
  if (d === 1) return "vence mañana";
  return `vence el ${fechaCorta.format(expira)}`;
}

const Vacio = ({ children }: { children: string }) => (
  <p className="py-6 text-center text-sm text-chocolate-600">{children}</p>
);

const Etiqueta = ({
  tono,
  children,
}: {
  tono: "rojo" | "amarillo" | "neutro";
  children: string;
}) => (
  <span
    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${tono === "rojo" ? "bg-rojo/15 text-rojo-texto" : tono === "amarillo" ? "bg-amarillo/30 text-chocolate" : "bg-crema-200 text-chocolate"}`}
  >
    {children}
  </span>
);

const enlaceInsumo = (id: number) => `/panel/inventario/${id}`;

function Perdidas({ a }: { a: AnalisisDelNegocio }) {
  const r = a.resumen;
  const filas = [
    ...r.porMotivo.map((m) => ({
      clave: m.motivo,
      nombre: NOMBRE_MOTIVO[m.motivo],
      valor: m.centavos,
      texto: formatearDolares(m.centavos),
    })),
    ...(r.sinExplicarCentavos > 0
      ? [
          {
            clave: "sin-explicar",
            nombre: "Faltó al contar",
            valor: r.sinExplicarCentavos,
            texto: formatearDolares(r.sinExplicarCentavos),
          },
        ]
      : []),
  ].sort((x, y) => y.valor - x.valor);
  return (
    <Bloque
      titulo="Por qué se pierde"
      ayuda="Lo que se botó o se dio sin venderse, a lo que costó."
    >
      <BarrasOrdenadas
        titulo="Pérdidas por motivo"
        vacio="No se registraron mermas en estos días."
        filas={filas}
      />
    </Bloque>
  );
}

function Comprar({ a }: { a: AnalisisDelNegocio }) {
  const total = a.comprar.reduce((s, c) => s + (c.costoCentavos ?? 0), 0);
  return (
    <Bloque
      titulo="Comprar ahora"
      ayuda={
        a.comprar.length
          ? `Lo que se acaba antes de que llegue el pedido. Unos ${formatearDolares(total)} en total.`
          : "Según lo que se usa cada día y lo que tarda el proveedor."
      }
      accion={{ href: "/panel/inventario/materia-prima", texto: "Ir a bodega" }}
    >
      {a.comprar.length === 0 ? (
        <Vacio>Nada urgente: todo alcanza hasta el próximo pedido.</Vacio>
      ) : (
        <ul className="divide-y divide-chocolate/10">
          {a.comprar.slice(0, 8).map((c) => (
            <li key={c.id} className="py-3 first:pt-0 last:pb-0">
              <Link
                href={enlaceInsumo(c.id)}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 hover:text-fucsia-700"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-semibold">{c.nombre}</span>
                  <Etiqueta tono={c.urgencia === "ya" ? "rojo" : "amarillo"}>
                    {c.urgencia === "ya" ? "Ya" : "Pronto"}
                  </Etiqueta>
                </span>
                <span className="text-right font-semibold tabular-nums">
                  {formatearCantidad(c.cantidad, c.unidad)}
                </span>
                <span className="text-sm text-chocolate-600">
                  Alcanza para{" "}
                  {c.cobertura < 1
                    ? "menos de un día"
                    : `${Math.floor(c.cobertura)} ${Math.floor(c.cobertura) === 1 ? "día" : "días"}`}
                  {" · "}el proveedor tarda {c.entrega}{" "}
                  {c.entrega === 1 ? "día" : "días"}
                </span>
                <span className="text-right text-sm text-chocolate-600 tabular-nums">
                  {c.costoCentavos !== null
                    ? `≈ ${formatearDolares(c.costoCentavos)}`
                    : "sin costo"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Bloque>
  );
}

function Pronostico({ a }: { a: AnalisisDelNegocio }) {
  const p = a.pronostico;
  const hoy = diaDeEcuador();
  const historia = p.historia.slice(-14);
  const dias: DiaPronostico[] = [
    ...historia.map((h) => ({
      etiqueta: diaLargo.format(deDia(h.dia)),
      eje: diaCorto.format(deDia(h.dia)),
      real: h.valor,
    })),
    ...p.dias.map((d) => ({
      etiqueta:
        d.dia === hoy
          ? `Hoy, ${diaLargo.format(deDia(d.dia))}`
          : diaLargo.format(deDia(d.dia)),
      eje: d.dia === hoy ? "Hoy" : diaCorto.format(deDia(d.dia)),
      p10: d.p10,
      p50: d.p50,
      p90: d.p90,
      ...(d.dia === hoy
        ? {
            real: p.hoyHastaAhora,
            nota: `Vendido hasta ahora: ${formatearDolares(p.hoyHastaAhora)}`,
          }
        : {}),
    })),
  ];
  const semana = p.dias.slice(0, 7);
  const esperado = semana.reduce((s, d) => s + d.p50, 0);
  return (
    <Bloque
      titulo="Lo que se espera vender"
      ayuda={`Próximos 7 días: unos ${formatearDolares(esperado)} (entre ${formatearDolares(semana.reduce((s, d) => s + d.p10, 0))} y ${formatearDolares(semana.reduce((s, d) => s + d.p90, 0))}). Sirve para planear compras y turnos.`}
    >
      {historia.length < 7 ? (
        <Vacio>
          Hace falta al menos una semana de ventas para pronosticar.
        </Vacio>
      ) : (
        <>
          <GraficoPronostico
            titulo="Ventas: lo vendido y lo esperado"
            dias={dias}
          />
          <p className="mt-3 text-sm text-chocolate-600">
            Se calcula con el promedio del mismo día de la semana.
            {p.wape !== null &&
              ` Con los días pasados se equivocó en un ${pct(p.wape)} en promedio; con más semanas de ventas, acierta más.`}
          </p>
        </>
      )}
    </Bloque>
  );
}

function Fugas({ a }: { a: AnalisisDelNegocio }) {
  const filas = a.fugas
    .filter((f) => f.mermaCentavos + f.sinExplicarCentavos > 0)
    .slice(0, 10);
  return (
    <Bloque
      titulo="Dónde se va cada insumo"
      ayuda="Lo que debió salir por las recetas vendidas frente a lo que se botó o faltó al contar."
    >
      {filas.length === 0 ? (
        <Vacio>Todo lo que salió de bodega fue por ventas.</Vacio>
      ) : (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: la tabla se desplaza de lado; con teclado también.
        <div tabIndex={0} className="-mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-chocolate/10 text-left text-xs text-chocolate-600">
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Insumo
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Por ventas
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Mermas
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Faltó al contar
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Sin vender
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  Se perdió
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/10">
              {filas.map((f) => (
                <tr key={f.id}>
                  <th
                    scope="row"
                    className="py-2.5 pr-3 text-left font-semibold"
                  >
                    <Link
                      href={enlaceInsumo(f.id)}
                      className="hover:text-fucsia-700"
                    >
                      {f.nombre}
                    </Link>
                    {f.conteoViejo && (
                      <span className="block text-xs font-normal text-chocolate-600">
                        Sin conteo en 2 semanas
                      </span>
                    )}
                  </th>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {formatearCantidad(f.teorico, f.unidad)}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {f.merma ? formatearCantidad(f.merma, f.unidad) : "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {f.sinExplicar > 0
                      ? formatearCantidad(f.sinExplicar, f.unidad)
                      : "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {f.porcentaje === null ? "—" : pct(f.porcentaje)}
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {formatearDolares(
                      f.mermaCentavos + Math.max(0, f.sinExplicarCentavos),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Bloque>
  );
}

function Vencimientos({ a }: { a: AnalisisDelNegocio }) {
  const porVencer = [...a.porVencer]
    .filter((v) => v.centavos >= 100)
    .sort((x, y) => (x.expiraEn?.getTime() ?? 0) - (y.expiraEn?.getTime() ?? 0))
    .slice(0, 8);
  const sobra = a.sobrestock.filter((s) => s.centavos >= 100).slice(0, 5);
  return (
    <Bloque
      titulo="Comprado de más"
      ayuda="Lo vencido en bodega, lo que se va a botar si se sigue usando al mismo ritmo y lo que alcanza para demasiado tiempo."
    >
      <div className="space-y-5">
        {a.vencidoEnBodega.length > 0 && (
          <ul className="space-y-2">
            {a.vencidoEnBodega.map((v) => (
              <li key={v.loteId}>
                <Link
                  href={enlaceInsumo(v.insumoId)}
                  className="flex items-center gap-3 rounded-2xl bg-rojo/8 px-4 py-3 hover:bg-rojo/12"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {v.nombre}: {formatearCantidad(v.seBota, v.unidad)}
                    </span>
                    <span className="text-sm text-chocolate-600">
                      {vence(v.expiraEn)} · darlo de baja
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatearDolares(v.centavos)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div>
          <h3 className="mb-2 text-sm font-semibold">Se va a botar</h3>
          {porVencer.length === 0 ? (
            <p className="text-sm text-chocolate-600">
              Todo se alcanza a usar antes de vencer.
            </p>
          ) : (
            <ul className="divide-y divide-chocolate/10">
              {porVencer.map((v) => (
                <li key={v.loteId} className="flex items-baseline gap-3 py-2">
                  <Link
                    href={enlaceInsumo(v.insumoId)}
                    className="min-w-0 flex-1 hover:text-fucsia-700"
                  >
                    <span className="font-semibold">{v.nombre}</span>
                    <span className="text-sm text-chocolate-600">
                      {" "}
                      · {formatearCantidad(v.seBota, v.unidad)} de{" "}
                      {formatearCantidad(v.restante, v.unidad)} ·{" "}
                      {vence(v.expiraEn)}
                    </span>
                  </Link>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatearDolares(v.centavos)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {sobra.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold">
              Alcanza para demasiado
            </h3>
            <ul className="divide-y divide-chocolate/10">
              {sobra.map((s) => (
                <li key={s.id} className="flex items-baseline gap-3 py-2">
                  <Link
                    href={enlaceInsumo(s.id)}
                    className="min-w-0 flex-1 hover:text-fucsia-700"
                  >
                    <span className="font-semibold">{s.nombre}</span>
                    <span className="text-sm text-chocolate-600">
                      {" "}
                      ·{" "}
                      {s.cobertura === null
                        ? "no se usó en estos días"
                        : `alcanza para ${Math.round(s.cobertura)} días`}
                    </span>
                  </Link>
                  <span className="text-sm text-chocolate-600 tabular-nums">
                    {formatearDolares(s.centavos)} parados
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Bloque>
  );
}

const CLASES: { clase: ClaseMenu; titulo: string; consejo: string }[] = [
  {
    clase: "estrella",
    titulo: "Estrellas",
    consejo: "Se venden mucho y dejan buen margen. Cuidarlas.",
  },
  {
    clase: "popular",
    titulo: "Populares de poco margen",
    consejo: "Se venden mucho pero dejan poco. Revisar receta o precio.",
  },
  {
    clase: "rentable",
    titulo: "Rentables de poca venta",
    consejo: "Dejan buen margen pero se piden poco. Promocionarlas.",
  },
  {
    clase: "revisar",
    titulo: "Por revisar",
    consejo: "Se venden poco y dejan poco. ¿Cambiar o sacar?",
  },
];

function Menu({ a }: { a: AnalisisDelNegocio }) {
  const items = a.menu.items;
  const vendido = items.reduce(
    (s, i) => s + i.precioCobradoCentavos * i.vendidos,
    0,
  );
  const costo = items.reduce((s, i) => s + i.costoCentavos * i.vendidos, 0);
  const altos = items
    .filter((i) => i.vendidos > 0 && (i.costoPorcentaje ?? 0) > 0.35)
    .sort((x, y) => (y.costoPorcentaje ?? 0) - (x.costoPorcentaje ?? 0));
  return (
    <Bloque
      titulo="Cuánto deja cada producto"
      ayuda={`Precio sin IVA menos lo que cuesta su receta. En promedio, la receta se lleva el ${pct(vendido ? costo / vendido : null)} de lo que se cobra (en heladerías se busca entre 20 y 30 %).`}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {CLASES.map((c) => {
          const lista = items
            .filter((i) => i.clase === c.clase)
            .sort((x, y) => y.margen * y.vendidos - x.margen * x.vendidos);
          return (
            <section
              key={c.clase}
              aria-label={c.titulo}
              className="rounded-2xl bg-crema-200/70 p-4"
            >
              <h3 className="flex items-baseline justify-between gap-2 font-semibold">
                {c.titulo}
                <span className="text-sm font-normal text-chocolate-600">
                  {lista.length}
                </span>
              </h3>
              <p className="mt-0.5 text-sm text-chocolate-600">{c.consejo}</p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {lista.slice(0, 5).map((i) => (
                  <li key={i.id} className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate">{i.nombre}</span>
                    <span className="shrink-0 text-chocolate-600 tabular-nums">
                      {i.vendidos} u. · deja {formatearDolares(i.margen)}
                    </span>
                  </li>
                ))}
                {lista.length > 5 && (
                  <li>
                    <ListaFlotante
                      titulo={`${c.titulo}: ${lista.length}`}
                      elementos={lista.map((i) => ({
                        clave: i.id,
                        nombre: i.nombre,
                        detalle: `${i.vendidos} u. · deja ${formatearDolares(i.margen)}`,
                      }))}
                    >
                      y {lista.length - 5} más
                    </ListaFlotante>
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
      {altos.length > 0 && (
        <p className="mt-4 text-sm text-chocolate-600">
          Receta cara para su precio (más de 35 %):{" "}
          {altos
            .slice(0, 5)
            .map((i) => `${i.nombre} (${pct(i.costoPorcentaje)})`)
            .join(", ")}
          .
        </p>
      )}
    </Bloque>
  );
}

function Cajas({ a }: { a: AnalisisDelNegocio }) {
  return (
    <Bloque
      titulo="Cajas y personas"
      ayuda="Descuadres, anulaciones y mermas de cada quien, para ver si algo se repite."
      accion={{ href: "/panel/cierres", texto: "Ver cierres" }}
    >
      {a.personas.length === 0 ? (
        <Vacio>Nadie ha cobrado en estos días.</Vacio>
      ) : (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: la tabla se desplaza de lado; con teclado también.
        <div tabIndex={0} className="-mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[30rem] text-sm">
            <thead>
              <tr className="border-b border-chocolate/10 text-left text-xs text-chocolate-600">
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Persona
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Turnos
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Anuló
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Faltó
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  Sobró
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  Mermas
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/10">
              {a.personas.map((p) => (
                <tr key={p.id}>
                  <th
                    scope="row"
                    className="py-2.5 pr-3 text-left font-semibold"
                  >
                    {p.nombre}
                  </th>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {p.turnos}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {p.anuladas
                      ? `${p.anuladas} · ${formatearDolares(p.anuladoCentavos)}`
                      : "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {p.faltanteCentavos
                      ? formatearDolares(p.faltanteCentavos)
                      : "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">
                    {p.sobranteCentavos
                      ? formatearDolares(p.sobranteCentavos)
                      : "—"}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    {p.mermaCentavos ? formatearDolares(p.mermaCentavos) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {a.turnos.some((t) => t.diferenciaCentavos !== 0) && (
        <>
          <h3 className="mt-5 mb-2 text-sm font-semibold">
            Turnos que no cuadraron
          </h3>
          <ul className="divide-y divide-chocolate/10">
            {a.turnos
              .filter((t) => t.diferenciaCentavos !== 0)
              .map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/panel/cierres/${t.id}`}
                    className="flex items-baseline gap-3 py-2 hover:text-fucsia-700"
                  >
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="font-semibold">
                        {t.caja},{" "}
                        {t.cerradoEn ? fechaCorta.format(t.cerradoEn) : ""}
                      </span>
                      <span className="text-chocolate-600">
                        {" "}
                        · {t.cajeros.join(" y ")}
                        {t.anuladas
                          ? ` · ${t.anuladas} anulada${t.anuladas === 1 ? "" : "s"}`
                          : ""}
                        {t.mermaCentavos
                          ? ` · mermas ${formatearDolares(t.mermaCentavos)}`
                          : ""}
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      {t.diferenciaCentavos > 0 ? "Sobró " : "Faltó "}
                      {formatearDolares(Math.abs(t.diferenciaCentavos))}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </>
      )}
    </Bloque>
  );
}

async function Contenido() {
  const a = await analisisDelNegocio(db, { dias: DIAS });
  const r = a.resumen;
  return (
    <div className="space-y-5">
      <dl className="entrada grid grid-cols-2 gap-3 [--paso:2] sm:gap-4 xl:grid-cols-4">
        <Cifra
          nombre="Se botó o se regaló"
          valor={formatearDolares(r.mermaCentavos)}
          contexto={
            r.mermaPorcentaje === null
              ? "Mermas registradas"
              : `El ${pct(r.mermaPorcentaje)} de lo comprado`
          }
        />
        <Cifra
          nombre="Faltó al contar"
          valor={formatearDolares(r.sinExplicarCentavos)}
          contexto={
            r.insumosSinConteo > 0
              ? `${r.insumosSinConteo} ${r.insumosSinConteo === 1 ? "insumo" : "insumos"} sin contar en 2 semanas`
              : "Sin explicación en los conteos"
          }
        />
        <Cifra
          nombre="Se va a vencer"
          valor={formatearDolares(
            r.porVencerCentavos + r.vencidoEnBodegaCentavos,
          )}
          contexto={
            r.vencidoEnBodegaCentavos > 0
              ? `${formatearDolares(r.vencidoEnBodegaCentavos)} ya vencido en bodega`
              : "Si se sigue usando al mismo ritmo"
          }
        />
        <Cifra
          nombre="Comprado"
          valor={formatearDolares(r.comprasCentavos)}
          contexto={`En ${DIAS} días, según los ingresos con costo`}
        />
      </dl>

      <div className="entrada grid gap-5 [--paso:3] lg:grid-cols-2">
        <Comprar a={a} />
        <Perdidas a={a} />
      </div>

      <div className="entrada [--paso:4]">
        <Pronostico a={a} />
      </div>

      <div className="entrada grid gap-5 [--paso:5] xl:grid-cols-[1.5fr_1fr]">
        <Fugas a={a} />
        <Vencimientos a={a} />
      </div>

      <div className="entrada grid gap-5 [--paso:6] xl:grid-cols-[1.3fr_1fr]">
        <Menu a={a} />
        <Cajas a={a} />
      </div>

      <details className="entrada rounded-3xl bg-papel p-5 text-sm text-chocolate-600 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] [--paso:7] sm:p-6">
        <summary className="cursor-pointer font-semibold text-chocolate">
          Cómo se calcula
        </summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li>
            Los dólares salen de lo que se pagó en cada ingreso (promedio de los
            últimos 90 días). Un ingreso sin costo no entra en las cifras.
          </li>
          <li>
            «Comprar ahora»: se pide cuando lo que queda no cubre los días de
            entrega más un margen de seguridad (para 95 de cada 100 días). Se
            pide para cubrir la entrega y una semana, sin pasar de lo que cabe
            en bodega ni de lo que dura.
          </li>
          <li>
            «Se va a botar»: se usa primero lo que vence antes, al ritmo
            promedio de los últimos {DIAS} días.
          </li>
          <li>
            «Faltó al contar» es la diferencia de los conteos físicos: lo que no
            se vendió ni se registró como merma. Contar cada semana lo hace más
            preciso.
          </li>
          <li>
            Productos: popular si vende al menos el 70 % de lo que le tocaría en
            partes iguales; rentable si deja más que el margen promedio (método
            de Kasavana y Smith).
          </li>
        </ul>
      </details>
    </div>
  );
}

export default async function PaginaAnalisis() {
  // Antes de empezar a enviar la página, para que sin permiso dé 403.
  await exigirPermiso("analisis:ver");
  return (
    <Escena>
      <section className="max-w-7xl">
        <Link
          href="/panel/informe"
          transitionTypes={VOLVER}
          className="entrada mb-4 inline-block text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline"
        >
          <Flecha direccion="izquierda" className="mr-1" />
          Informe
        </Link>
        <header className="mb-6">
          <h1 className="entrada text-4xl [--paso:1]">Análisis</h1>
          <p className="entrada mt-2 max-w-2xl text-chocolate-600 [--paso:1]">
            Dónde se pierde plata, qué comprar y cuánto se espera vender. Mira
            los últimos {DIAS} días.
          </p>
        </header>
        <Contenido />
      </section>
    </Escena>
  );
}
