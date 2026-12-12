/**
 * Libro de Excel con el resumen del panel de gestión: las mismas cifras
 * que se ven en pantalla, en hojas listas para imprimir o seguir
 * trabajando. Los montos van como números con formato de dólares.
 */
import ExcelJS from "exceljs";
import type {
  cierresDescuadrados,
  insumosBajos,
  masVendidos,
  PuntoSerie,
  TotalesDeVentas,
  ventasPorCajero,
} from "@/datos/resumen";
import type { diferenciasDeCaja } from "@/datos/revision";
import { formatearCantidad } from "./cantidades";
import { encabezado, filaDeTitulos } from "./excel-facturas";

const DOLARES = '"$"#,##0.00';
const PORCENTAJE = "0%";
const GRIS = "FF8A7466";
const CREMA_OSCURA = "FFF3E6D3";
const dolares = (centavos: number) => centavos / 100;

const FORMA_PAGO = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
} as const;

export type DatosResumen = {
  local: string;
  periodo: string;
  rangoTexto: string;
  comparacion: string;
  generadoEn: Date;
  porHora: boolean;
  totales: TotalesDeVentas;
  anterior: TotalesDeVentas;
  serie: PuntoSerie[];
  serieAnterior: PuntoSerie[];
  top: Awaited<ReturnType<typeof masVendidos>>;
  cajeros: Awaited<ReturnType<typeof ventasPorCajero>>;
  bajos: Awaited<ReturnType<typeof insumosBajos>>;
  descuadres: Awaited<ReturnType<typeof cierresDescuadrados>>;
  diferencias: Awaited<ReturnType<typeof diferenciasDeCaja>>;
};

function hoja(
  libro: ExcelJS.Workbook,
  nombre: string,
  datos: DatosResumen,
  titulo: string,
  columnas: { titulo: string; ancho: number; formato?: string }[],
) {
  const h = libro.addWorksheet(nombre, {
    views: [{ state: "frozen", ySplit: 4 }],
    pageSetup: { fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 },
  });
  encabezado(
    h,
    `${datos.local} · ${titulo}`,
    `${datos.periodo} (${datos.rangoTexto}). Generado el ${datos.generadoEn.toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}`,
    columnas.length,
  );
  columnas.forEach((c, i) => {
    const col = h.getColumn(i + 1);
    col.width = c.ancho;
    if (c.formato) col.numFmt = c.formato;
  });
  filaDeTitulos(h.addRow(columnas.map((c) => c.titulo)));
  return h;
}

function filaTotal(fila: ExcelJS.Row) {
  fila.font = { bold: true };
  fila.eachCell((c) => {
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: CREMA_OSCURA },
    };
  });
}

function variacion(actual: number, antes: number) {
  return antes > 0 ? (actual - antes) / antes : null;
}

export async function libroDeResumen(datos: DatosResumen) {
  const libro = new ExcelJS.Workbook();
  libro.creator = datos.local;
  libro.created = datos.generadoEn;
  const t = datos.totales;
  const a = datos.anterior;

  // 1. Resumen: cifras con su comparación.
  const r = hoja(libro, "Resumen", datos, "Resumen", [
    { titulo: "Cifra", ancho: 34 },
    { titulo: datos.periodo, ancho: 16 },
    { titulo: "Para comparar", ancho: 16 },
    { titulo: "Variación", ancho: 12, formato: PORCENTAJE },
  ]);
  const cifras: [string, number, number, boolean][] = [
    ["Vendido", t.totalCentavos, a.totalCentavos, true],
    ["Ventas", t.ventas, a.ventas, false],
    [
      "Ticket promedio",
      t.ticketPromedioCentavos,
      a.ticketPromedioCentavos,
      true,
    ],
    ["IVA cobrado", t.ivaCentavos, a.ivaCentavos, true],
    ["Descuentos", t.descuentosCentavos, a.descuentosCentavos, true],
    [
      "Ahorro por promociones",
      t.ahorroPromocionesCentavos,
      a.ahorroPromocionesCentavos,
      true,
    ],
    ["Ventas anuladas", t.anuladas.ventas, a.anuladas.ventas, false],
    ["Monto anulado", t.anuladas.totalCentavos, a.anuladas.totalCentavos, true],
  ];
  for (const [nombre, actual, antes, dinero] of cifras) {
    const fila = r.addRow([
      nombre,
      dinero ? dolares(actual) : actual,
      dinero ? dolares(antes) : antes,
      variacion(actual, antes),
    ]);
    if (dinero) {
      fila.getCell(2).numFmt = DOLARES;
      fila.getCell(3).numFmt = DOLARES;
    }
  }
  const nota = r.addRow([`Se compara con ${datos.comparacion}.`]);
  nota.font = { italic: true, size: 9, color: { argb: GRIS } };
  r.addRow([]);
  filaDeTitulos(r.addRow(["Forma de pago", "Monto", "Ventas", "Porcentaje"]));
  for (const m of t.porMetodo) {
    const fila = r.addRow([
      FORMA_PAGO[m.metodo],
      dolares(m.totalCentavos),
      m.ventas,
      t.totalCentavos > 0 ? m.totalCentavos / t.totalCentavos : 0,
    ]);
    fila.getCell(2).numFmt = DOLARES;
    fila.getCell(3).numFmt = "0";
  }
  const total = r.addRow(["Total", dolares(t.totalCentavos), t.ventas, 1]);
  total.getCell(2).numFmt = DOLARES;
  total.getCell(3).numFmt = "0";
  filaTotal(total);

  // 2. Por hora o por día, con la comparación.
  const s = hoja(
    libro,
    datos.porHora ? "Por hora" : "Por día",
    datos,
    datos.porHora ? "Ventas por hora" : "Ventas por día",
    [
      { titulo: datos.porHora ? "Hora" : "Día", ancho: 16 },
      { titulo: "Vendido", ancho: 14, formato: DOLARES },
      { titulo: "Ventas", ancho: 10 },
      { titulo: "Para comparar", ancho: 16, formato: DOLARES },
    ],
  );
  datos.serie.forEach((p, i) => {
    if (datos.porHora && p.ventas === 0 && !datos.serieAnterior[i]?.ventas)
      return;
    s.addRow([
      datos.porHora ? `${p.clave}:00 a ${Number(p.clave) + 1}:00` : p.clave,
      dolares(p.totalCentavos),
      p.ventas,
      datos.serieAnterior[i]
        ? dolares(datos.serieAnterior[i].totalCentavos)
        : null,
    ]);
  });

  // 3. Más vendidos.
  const m = hoja(libro, "Más vendidos", datos, "Lo más vendido", [
    { titulo: "Puesto", ancho: 8 },
    { titulo: "Producto", ancho: 32 },
    { titulo: "Unidades", ancho: 10 },
    { titulo: "Vendido", ancho: 14, formato: DOLARES },
  ]);
  datos.top.forEach((p, i) => {
    m.addRow([i + 1, p.nombre, p.unidades, dolares(p.totalCentavos)]);
  });

  // 4. Por cajero.
  const c = hoja(libro, "Por cajero", datos, "Por cajero", [
    { titulo: "Persona", ancho: 28 },
    { titulo: "Ventas", ancho: 10 },
    { titulo: "Vendido", ancho: 14, formato: DOLARES },
    { titulo: "Del total", ancho: 10, formato: PORCENTAJE },
  ]);
  for (const x of datos.cajeros)
    c.addRow([
      x.nombre,
      x.ventas,
      dolares(x.totalCentavos),
      t.totalCentavos > 0 ? x.totalCentavos / t.totalCentavos : 0,
    ]);

  // 5. Por reponer (a la fecha de hoy).
  const b = hoja(
    libro,
    "Por reponer",
    datos,
    "Materia prima por reponer (hoy)",
    [
      { titulo: "Insumo", ancho: 30 },
      { titulo: "Estado", ancho: 10 },
      { titulo: "Queda", ancho: 16 },
      { titulo: "Mínimo", ancho: 16 },
    ],
  );
  for (const i of datos.bajos.insumos)
    b.addRow([
      i.nombre,
      i.agotado ? "Agotado" : "Bajo",
      formatearCantidad(i.stock, i.unidad),
      formatearCantidad(i.minimo, i.unidad),
    ]);
  if (datos.bajos.insumos.length === 0)
    b.addRow(["Todo está sobre su mínimo."]);

  // 6. Cierres que no cuadraron.
  const d = hoja(libro, "Descuadres", datos, "Cierres que no cuadraron", [
    { titulo: "Caja", ancho: 12 },
    { titulo: "Cerrada el", ancho: 18, formato: "dd/mm/yyyy hh:mm" },
    { titulo: "Cerró", ancho: 24 },
    { titulo: "Debía haber", ancho: 14, formato: DOLARES },
    { titulo: "Se contó", ancho: 14, formato: DOLARES },
    { titulo: "Diferencia", ancho: 14, formato: DOLARES },
    { titulo: "Nota", ancho: 40 },
    { titulo: "Revisión", ancho: 16 },
  ]);
  for (const x of datos.descuadres)
    d.addRow([
      x.caja,
      x.cerradoEn ? new Date(x.cerradoEn.getTime() - 5 * 3_600_000) : null,
      x.cerradoPor,
      dolares(x.esperado ?? 0),
      dolares(x.contado ?? 0),
      dolares(x.diferenciaCentavos),
      x.nota,
      x.revision === "aprobado"
        ? x.diferenciaCentavos < 0
          ? "Visto bueno: lo pone el local"
          : "Visto bueno"
        : x.revision === "no_aprobado"
          ? "Sin visto bueno: se descuenta a quien cerró"
          : "Por revisar",
    ]);
  if (datos.descuadres.length === 0) d.addRow(["Todos los cierres cuadraron."]);

  // 7. A descontar del sueldo (faltantes sin visto bueno).
  const ds = hoja(libro, "A descontar", datos, "A descontar por faltantes", [
    { titulo: "Persona", ancho: 28 },
    { titulo: "A descontar", ancho: 14, formato: DOLARES },
  ]);
  for (const x of datos.diferencias.descuentos)
    ds.addRow([x.nombre, dolares(x.totalCentavos)]);
  if (datos.diferencias.descuentos.length === 0) ds.addRow(["A nadie."]);
  ds.addRow([]);
  for (const [texto, centavos] of [
    ["Sobró en total", datos.diferencias.sobranteCentavos],
    ["Faltó en total", datos.diferencias.faltanteCentavos],
    ["Lo pone el local", datos.diferencias.localCentavos],
  ] as const)
    ds.addRow([texto, dolares(centavos)]).getCell(2).numFmt = DOLARES;
  if (datos.diferencias.pendientes > 0)
    ds.addRow([`${datos.diferencias.pendientes} cierre(s) por revisar`]);

  return Buffer.from(await libro.xlsx.writeBuffer());
}
