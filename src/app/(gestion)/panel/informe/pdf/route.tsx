/**
 * Descarga del Informe en PDF (solo administración), del periodo elegido.
 */
import { renderToBuffer } from "@react-pdf/renderer";
import { analisisDelNegocio } from "@/datos/analisis";
import {
  claveDeDia,
  insumosBajos,
  masVendidos,
  NOMBRE_PERIODO_PANEL,
  PERIODOS_PANEL,
  rangoDePeriodo,
  totalesDeVentas,
  ventasPorCaja,
  ventasPorCajero,
  ventasPorDia,
  ventasPorHora,
} from "@/datos/resumen";
import { diferenciasDeCaja } from "@/datos/revision";
import { db } from "@/db";
import { InformePdf } from "@/lib/pdf-informe";
import { autorizarApi } from "@/lib/sesion";

export async function GET(request: Request) {
  const { error, sesion } = await autorizarApi("resumen:local");
  if (error) return error;

  const q = new URL(request.url).searchParams;
  const periodo = PERIODOS_PANEL.find((p) => p === q.get("periodo")) ?? "hoy";
  const ahora = new Date();
  const rango = rangoDePeriodo(periodo, ahora.getTime());
  const porHora = rango.dias === 1;
  const serie = porHora ? ventasPorHora : ventasPorDia;

  const [
    totales,
    anterior,
    puntos,
    puntosAntes,
    top,
    cajeros,
    porCaja,
    bajos,
    diferencias,
    analisis,
    ajustes,
  ] = await Promise.all([
    totalesDeVentas(db, rango.actual),
    totalesDeVentas(db, rango.anterior),
    serie(db, rango.actual),
    serie(db, rango.anterior),
    masVendidos(db, rango.actual, { limite: 20 }),
    ventasPorCajero(db, rango.actual),
    ventasPorCaja(db, rango.actual),
    insumosBajos(db, 100),
    diferenciasDeCaja(db, rango.actual),
    // Mermas, márgenes y personas en la misma ventana del periodo.
    analisisDelNegocio(db, {
      ahora: rango.actual.hasta.getTime(),
      dias: Math.max(1, rango.dias),
    }),
    db.query.ajusteLocal.findFirst({ columns: { nombre: true } }),
  ]);

  const pdf = await renderToBuffer(
    <InformePdf
      d={{
        local: ajustes?.nombre ?? "Rosinelda",
        periodo: NOMBRE_PERIODO_PANEL[periodo],
        desde: rango.actual.desde,
        hasta: rango.actual.hasta,
        comparacion: rango.comparacion,
        generadoEn: ahora,
        generadoPor: sesion?.user.name ?? "Administración",
        porHora,
        totales,
        anterior,
        serie: puntos,
        serieAnterior: puntosAntes,
        top,
        cajeros,
        porCaja,
        bajos,
        diferencias,
        analisis,
      }}
    />,
  );
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="informe-${claveDeDia(ahora.getTime())}-${periodo}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
