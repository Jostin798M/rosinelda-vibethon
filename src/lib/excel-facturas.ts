/**
 * Libro de Excel con las facturas: una hoja con el detalle (lista para
 * filtrar y ordenar) y otra con el resumen por forma de pago, cajero y
 * caja. Los montos van como números con formato de dólares (se pueden
 * sumar), las fechas en hora de Ecuador y las anuladas en gris tachado.
 */
import ExcelJS from "exceljs";
import type { FacturaExportada } from "@/datos/ventas";

const CHOCOLATE = "FF3D1C0C";
const CREMA = "FFFFF7EC";
const CREMA_OSCURA = "FFF3E6D3";
const FUCSIA = "FFC0145F";
const GRIS = "FF8A7466";
const DOLARES = '"$"#,##0.00';
/** Ecuador continental: UTC−5 todo el año. */
const DESFASE_ECUADOR = 5 * 3_600_000;

const FORMA_PAGO = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
} as const;

/**
 * Excel no guarda zona horaria: se escribe la hora de Ecuador como si
 * fuera UTC para que se vea igual que en la caja.
 */
const horaEcuador = (d: Date) => new Date(d.getTime() - DESFASE_ECUADOR);
const dolares = (centavos: number) => centavos / 100;

type Libro = {
  local: string;
  /** Texto con los filtros aplicados, para el encabezado. */
  filtros: string;
  generadoEn: Date;
  facturas: FacturaExportada[];
  /** Hay más de las que caben: se avisa en el encabezado. */
  recortado: boolean;
};

export function encabezado(
  hoja: ExcelJS.Worksheet,
  titulo: string,
  subtitulo: string,
  columnas: number,
) {
  hoja.mergeCells(1, 1, 1, columnas);
  hoja.mergeCells(2, 1, 2, columnas);
  const t = hoja.getCell(1, 1);
  t.value = titulo;
  t.font = {
    name: "Calibri",
    size: 16,
    bold: true,
    color: { argb: CHOCOLATE },
  };
  hoja.getRow(1).height = 26;
  const s = hoja.getCell(2, 1);
  s.value = subtitulo;
  s.font = { name: "Calibri", size: 10, color: { argb: GRIS } };
  hoja.getRow(3).height = 6;
}

export function filaDeTitulos(fila: ExcelJS.Row) {
  fila.height = 22;
  fila.eachCell((c) => {
    c.font = { bold: true, color: { argb: CREMA } };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: CHOCOLATE },
    };
    c.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    c.border = { bottom: { style: "thin", color: { argb: CHOCOLATE } } };
  });
}

const COLUMNAS: {
  titulo: string;
  ancho: number;
  formato?: string;
  dinero?: boolean;
}[] = [
  { titulo: "N.º de factura", ancho: 20 },
  { titulo: "Fecha", ancho: 12, formato: "dd/mm/yyyy" },
  { titulo: "Hora", ancho: 8, formato: "hh:mm" },
  { titulo: "Cliente", ancho: 28 },
  { titulo: "Identificación", ancho: 15 },
  { titulo: "Subtotal", ancho: 11, formato: DOLARES, dinero: true },
  { titulo: "Descuento", ancho: 11, formato: DOLARES, dinero: true },
  { titulo: "IVA %", ancho: 7, formato: "0%" },
  { titulo: "IVA", ancho: 10, formato: DOLARES, dinero: true },
  { titulo: "Total", ancho: 11, formato: DOLARES, dinero: true },
  { titulo: "Forma de pago", ancho: 14 },
  { titulo: "Estado", ancho: 10 },
  { titulo: "Cobró", ancho: 22 },
  { titulo: "Caja", ancho: 10 },
  { titulo: "Motivo de anulación", ancho: 32 },
  { titulo: "Anuló", ancho: 22 },
  { titulo: "Anulada el", ancho: 17, formato: "dd/mm/yyyy hh:mm" },
];

/** Hoja «Facturas»: una fila por factura y los totales de las vigentes. */
function hojaFacturas(libro: ExcelJS.Workbook, datos: Libro) {
  const hoja = libro.addWorksheet("Facturas", {
    views: [{ state: "frozen", ySplit: 4, xSplit: 1 }],
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9,
    },
  });
  const n = COLUMNAS.length;
  encabezado(
    hoja,
    `${datos.local} · Facturas`,
    `${datos.filtros}. ${datos.facturas.length} facturas${datos.recortado ? " (solo las primeras: acota el periodo para ver el resto)" : ""}. Generado el ${datos.generadoEn.toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}`,
    n,
  );
  COLUMNAS.forEach((c, i) => {
    const col = hoja.getColumn(i + 1);
    col.width = c.ancho;
    if (c.formato) col.numFmt = c.formato;
  });
  filaDeTitulos(hoja.addRow(COLUMNAS.map((c) => c.titulo)));

  datos.facturas.forEach((f, i) => {
    const local = horaEcuador(f.emitidaEn);
    const anulada = f.estado === "anulada";
    const fila = hoja.addRow([
      f.numeroCompleto,
      local,
      local,
      f.clienteNombre,
      f.clienteIdentificacion,
      dolares(f.subtotalCentavos),
      dolares(f.descuentoCentavos),
      f.ivaBp / 10_000,
      dolares(f.ivaCentavos),
      dolares(f.totalCentavos),
      FORMA_PAGO[f.formaPago],
      anulada ? "Anulada" : "Vigente",
      f.cobro,
      f.caja ?? "",
      f.motivoAnulacion ?? "",
      f.anuladaPor ?? "",
      f.anuladaEn ? horaEcuador(f.anuladaEn) : "",
    ]);
    fila.font = anulada ? { color: { argb: GRIS }, italic: true } : {};
    if (i % 2 === 1) {
      fila.eachCell({ includeEmpty: true }, (c) => {
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: CREMA },
        };
      });
    }
    const estado = fila.getCell(12);
    estado.font = anulada
      ? { bold: true, color: { argb: FUCSIA } }
      : { color: { argb: CHOCOLATE } };
    if (anulada)
      fila.getCell(10).font = { strike: true, color: { argb: GRIS } };
  });

  const primera = 5;
  const ultima = hoja.rowCount;
  hoja.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: Math.max(4, ultima), column: n },
  };

  // Totales: solo las vigentes (las anuladas no son venta).
  if (datos.facturas.length > 0) {
    hoja.addRow([]);
    const vigentes = datos.facturas.filter((f) => f.estado === "emitida");
    const suma = (k: keyof FacturaExportada) =>
      vigentes.reduce((s, f) => s + Number(f[k] ?? 0), 0) / 100;
    const total = hoja.addRow([`Total vigentes (${vigentes.length})`]);
    const formula = (col: string, resultado: number) => ({
      formula: `SUMIFS(${col}${primera}:${col}${ultima},L${primera}:L${ultima},"Vigente")`,
      result: resultado,
    });
    total.getCell(6).value = formula("F", suma("subtotalCentavos"));
    total.getCell(7).value = formula("G", suma("descuentoCentavos"));
    total.getCell(9).value = formula("I", suma("ivaCentavos"));
    total.getCell(10).value = formula("J", suma("totalCentavos"));
    total.height = 22;
    total.eachCell({ includeEmpty: true }, (c, col) => {
      if (col > n) return;
      c.font = { bold: true, color: { argb: CHOCOLATE } };
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: CREMA_OSCURA },
      };
      c.border = { top: { style: "medium", color: { argb: CHOCOLATE } } };
      c.alignment = { vertical: "middle" };
    });
  }
}

type Grupo = { nombre: string; cantidad: number; centavos: number };

function agrupar(
  facturas: FacturaExportada[],
  clave: (f: FacturaExportada) => string,
): Grupo[] {
  const m = new Map<string, Grupo>();
  for (const f of facturas) {
    const k = clave(f);
    const g = m.get(k) ?? { nombre: k, cantidad: 0, centavos: 0 };
    g.cantidad += 1;
    g.centavos += f.totalCentavos;
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.centavos - a.centavos);
}

/** Hoja «Resumen»: vigentes por forma de pago, cajero y caja. */
function hojaResumen(libro: ExcelJS.Workbook, datos: Libro) {
  const hoja = libro.addWorksheet("Resumen");
  hoja.getColumn(1).width = 26;
  hoja.getColumn(2).width = 12;
  hoja.getColumn(3).width = 14;
  hoja.getColumn(4).width = 10;
  hoja.getColumn(3).numFmt = DOLARES;
  hoja.getColumn(4).numFmt = "0.0%";
  encabezado(
    hoja,
    `${datos.local} · Resumen`,
    `${datos.filtros}. Solo facturas vigentes.`,
    4,
  );

  const vigentes = datos.facturas.filter((f) => f.estado === "emitida");
  const anuladas = datos.facturas.length - vigentes.length;
  const totalVigente = vigentes.reduce((s, f) => s + f.totalCentavos, 0);

  const bloque = (titulo: string, grupos: Grupo[]) => {
    filaDeTitulos(hoja.addRow([titulo, "Facturas", "Total", "Parte"]));
    for (const g of grupos) {
      hoja.addRow([
        g.nombre,
        g.cantidad,
        dolares(g.centavos),
        totalVigente ? g.centavos / totalVigente : 0,
      ]);
    }
    hoja.addRow([]);
  };

  const r = hoja.addRow([
    "Vendido (vigentes)",
    vigentes.length,
    dolares(totalVigente),
  ]);
  r.font = { bold: true, size: 12 };
  const a = hoja.addRow(["Anuladas", anuladas]);
  a.font = { color: { argb: anuladas ? FUCSIA : GRIS } };
  hoja.addRow([]);
  bloque(
    "Forma de pago",
    agrupar(vigentes, (f) => FORMA_PAGO[f.formaPago]),
  );
  bloque(
    "Cobró",
    agrupar(vigentes, (f) => f.cobro),
  );
  bloque(
    "Caja",
    agrupar(vigentes, (f) => f.caja ?? "Sin caja"),
  );
}

export async function libroDeFacturas(datos: Libro) {
  const libro = new ExcelJS.Workbook();
  libro.creator = datos.local;
  libro.created = datos.generadoEn;
  hojaFacturas(libro, datos);
  hojaResumen(libro, datos);
  return Buffer.from(await libro.xlsx.writeBuffer());
}
