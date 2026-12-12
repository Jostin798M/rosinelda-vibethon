/**
 * Descarga en Excel del resumen del panel (solo administración), con el
 * mismo periodo que se está viendo.
 */
import {
  cierresDescuadrados,
  claveDeDia,
  insumosBajos,
  masVendidos,
  NOMBRE_PERIODO_PANEL,
  PERIODOS_PANEL,
  rangoDePeriodo,
  totalesDeVentas,
  ventasPorCajero,
  ventasPorDia,
  ventasPorHora,
} from "@/datos/resumen";
import { diferenciasDeCaja } from "@/datos/revision";
import { db } from "@/db";
import { libroDeResumen } from "@/lib/excel-resumen";
import { autorizarApi } from "@/lib/sesion";

export async function GET(request: Request) {
  const { error } = await autorizarApi("resumen:local");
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
    bajos,
    descuadres,
    ajustes,
    diferencias,
  ] = await Promise.all([
    totalesDeVentas(db, rango.actual),
    totalesDeVentas(db, rango.anterior),
    serie(db, rango.actual),
    serie(db, rango.anterior),
    masVendidos(db, rango.actual, { limite: 50 }),
    ventasPorCajero(db, rango.actual),
    insumosBajos(db, 500),
    cierresDescuadrados(db, rango.actual, 200),
    db.query.ajusteLocal.findFirst({ columns: { nombre: true } }),
    diferenciasDeCaja(db, rango.actual),
  ]);
  const desde = claveDeDia(rango.actual.desde.getTime());
  const hasta = claveDeDia(rango.actual.hasta.getTime() - 1);
  const archivo = await libroDeResumen({
    local: ajustes?.nombre ?? "Rosinelda",
    periodo: NOMBRE_PERIODO_PANEL[periodo],
    rangoTexto: desde === hasta ? desde : `${desde} a ${hasta}`,
    comparacion: rango.comparacion,
    generadoEn: ahora,
    porHora,
    totales,
    anterior,
    serie: puntos,
    serieAnterior: puntosAntes,
    top,
    cajeros,
    bajos,
    descuadres,
    diferencias,
  });
  return new Response(new Uint8Array(archivo), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="resumen-${claveDeDia(ahora.getTime())}-${periodo}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
