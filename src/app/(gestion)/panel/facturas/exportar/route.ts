/**
 * Descarga en Excel de las facturas, con los mismos filtros que la lista
 * (periodo, búsqueda, forma de pago y estado).
 */
import {
  facturasParaExportar,
  inicioDePeriodo,
  MAXIMO_EXPORTAR,
  PERIODOS,
  type Periodo,
} from "@/datos/ventas";
import { db } from "@/db";
import { ESTADOS_FACTURA, METODOS_PAGO } from "@/db/esquema";
import { libroDeFacturas } from "@/lib/excel-facturas";
import { autorizarApi } from "@/lib/sesion";

const NOMBRE_PERIODO: Record<Periodo, string> = {
  hoy: "Hoy",
  semana: "Últimos 7 días",
  mes: "Últimos 30 días",
  todas: "Todas las fechas",
};

const fechaArchivo = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guayaquil" }).format(d);

export async function GET(request: Request) {
  // Todas las facturas con sus totales: solo administración.
  const { error } = await autorizarApi("resumen:local");
  if (error) return error;

  const q = new URL(request.url).searchParams;
  const texto = (q.get("q") ?? "").slice(0, 60);
  const periodo = PERIODOS.find((p) => p === q.get("periodo")) ?? "hoy";
  const pago = METODOS_PAGO.find((m) => m === q.get("pago"));
  const estado = ESTADOS_FACTURA.find((e) => e === q.get("estado"));

  const facturas = await facturasParaExportar(db, {
    texto,
    periodo,
    formaPago: pago,
    estado,
  });
  const local =
    (await db.query.ajusteLocal.findFirst({ columns: { nombre: true } }))
      ?.nombre ?? "Rosinelda";

  const ahora = new Date();
  const desde = inicioDePeriodo(periodo, ahora.getTime());
  const filtros = [
    desde
      ? `${NOMBRE_PERIODO[periodo]} (desde el ${desde.toLocaleDateString("es-EC", { timeZone: "America/Guayaquil" })})`
      : NOMBRE_PERIODO[periodo],
    `pago: ${pago ? { efectivo: "efectivo", tarjeta: "tarjeta", transferencia: "transferencia" }[pago] : "todos"}`,
    `estado: ${estado === "emitida" ? "vigentes" : estado === "anulada" ? "anuladas" : "todas"}`,
    texto ? `búsqueda «${texto}»` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const archivo = await libroDeFacturas({
    local,
    filtros,
    generadoEn: ahora,
    facturas,
    recortado: facturas.length >= MAXIMO_EXPORTAR,
  });
  const nombre = [
    "facturas",
    fechaArchivo(ahora),
    periodo,
    pago,
    estado === "emitida" ? "vigentes" : estado === "anulada" ? "anuladas" : "",
  ]
    .filter(Boolean)
    .join("-");
  return new Response(new Uint8Array(archivo), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombre}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
