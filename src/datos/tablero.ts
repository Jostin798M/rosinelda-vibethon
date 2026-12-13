import { and, count, eq, inArray, isNull } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { aviso, producto } from "@/db/esquema";
import { listarCajas } from "./cajas";
import { listarMesas } from "./mesas";
import {
  cierresDescuadrados,
  insumosBajos,
  masVendidos,
  rangoDePeriodo,
  totalesDeVentas,
  variacion,
  ventasPorHora,
} from "./resumen";

/**
 * El tablero de administración: como el de un auto, solo lo que importa
 * en este momento (cuánto se vendió, qué cajas y mesas están en uso) y
 * las alertas que piden hacer algo. Todo cabe en una pantalla.
 */
export async function datosDelTablero(db: DbOTx, ahora = Date.now()) {
  const r = rangoDePeriodo("hoy", ahora);
  const [
    hoy,
    antes,
    cajas,
    mesas,
    bajos,
    descuadres,
    reposiciones,
    top,
    horasHoy,
    horasAntes,
  ] = await Promise.all([
    totalesDeVentas(db, r.actual),
    totalesDeVentas(db, r.anterior),
    listarCajas(db, { soloActivas: true }),
    listarMesas(db),
    insumosBajos(db, 50),
    cierresDescuadrados(db, r.actual, 10),
    db
      .select({ n: count() })
      .from(aviso)
      .where(and(eq(aviso.tipo, "reposicion"), isNull(aviso.vistoEn))),
    masVendidos(db, r.actual, { limite: 4 }),
    ventasPorHora(db, r.actual),
    ventasPorHora(db, {
      desde: r.anterior.desde,
      // El día completo de la semana pasada, para ver cómo terminó.
      hasta: new Date(r.anterior.desde.getTime() + 86_400_000),
    }),
  ]);
  const fotos = top.length
    ? await db
        .select({ id: producto.id, imagenUrl: producto.imagenUrl })
        .from(producto)
        .where(
          inArray(
            producto.id,
            top.map((t) => t.productoId),
          ),
        )
    : [];
  const fotoDe = new Map(fotos.map((f) => [f.id, f.imagenUrl]));

  type Alerta = {
    nivel: "urgente" | "atencion";
    texto: string;
    detalle: string;
    href: string;
    boton: string;
  };
  const alertas: Alerta[] = [];
  const agotados = bajos.insumos.filter((b) => b.agotado);
  const pocos = bajos.insumos.filter((b) => !b.agotado);
  const nombres = (xs: { nombre: string }[]) =>
    xs.length <= 3
      ? xs.map((x) => x.nombre).join(", ")
      : `${xs
          .slice(0, 3)
          .map((x) => x.nombre)
          .join(", ")} y ${xs.length - 3} más`;
  if (agotados.length)
    alertas.push({
      nivel: "urgente",
      texto:
        agotados.length === 1
          ? "1 ingrediente se acabó"
          : `${agotados.length} ingredientes se acabaron`,
      detalle: nombres(agotados),
      href: "/panel/inventario/materia-prima",
      boton: "Ver bodega",
    });
  if (descuadres.length)
    alertas.push({
      nivel: "urgente",
      texto:
        descuadres.length === 1
          ? "1 cierre de caja con descuadre hoy"
          : `${descuadres.length} cierres de caja con descuadre hoy`,
      detalle: [...new Set(descuadres.map((d) => d.caja))].join(", "),
      href: "/panel/cierres",
      boton: "Revisar cierres",
    });
  const pedidos = reposiciones[0]?.n ?? 0;
  if (pedidos)
    alertas.push({
      nivel: "atencion",
      texto:
        pedidos === 1
          ? "Caja pidió reponer 1 producto"
          : `Caja pidió reponer ${pedidos} productos`,
      detalle: "Lo pidieron desde la caja.",
      href: "/panel/inventario",
      boton: "Ver pedidos",
    });
  if (pocos.length)
    alertas.push({
      nivel: "atencion",
      texto:
        pocos.length === 1
          ? "1 ingrediente está por acabarse"
          : `${pocos.length} ingredientes están por acabarse`,
      detalle: nombres(pocos),
      href: "/panel/inventario/materia-prima",
      boton: "Ver bodega",
    });

  const abiertas = cajas.filter((c) => c.turno);
  return {
    /** «el sábado pasado»: el mismo día de la semana anterior. */
    comparacion: `el ${new Intl.DateTimeFormat("es-EC", { weekday: "long", timeZone: "America/Guayaquil" }).format(r.anterior.desde)} pasado`,
    vendidoCentavos: hoy.totalCentavos,
    ventas: hoy.ventas,
    cambio: variacion(hoy.totalCentavos, antes.totalCentavos),
    cajas: {
      abiertas: abiertas.map((c) => ({
        nombre: c.nombre,
        quien: c.ocupante?.nombre ?? null,
      })),
      total: cajas.length,
    },
    mesas: {
      ocupadas: mesas.filter((m) => m.cuenta).length,
      total: mesas.length,
    },
    alertas,
    top: top.map((t) => ({
      ...t,
      imagenUrl: fotoDe.get(t.productoId) ?? null,
    })),
    /** De 8:00 a 21:00: lo vendido cada hora hoy y el mismo día de la semana pasada. */
    porHora: horasHoy.slice(8, 21).map((h, i) => ({
      hora: Number(h.clave),
      hoy: h.totalCentavos,
      antes: horasAntes[8 + i]?.totalCentavos ?? 0,
    })),
    horaActual: Number(
      new Intl.DateTimeFormat("en-GB", {
        hour: "numeric",
        hourCycle: "h23",
        timeZone: "America/Guayaquil",
      }).format(ahora),
    ),
  };
}
