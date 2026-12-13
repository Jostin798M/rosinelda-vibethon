/**
 * Inventario: insumos y sus movimientos.
 *
 * Regla de oro: el stock nunca se cambia directamente. Todo pasa por
 * `moverStock`, que en una sola instrucción suma o resta y comprueba que
 * no quede negativo, y deja un movimiento con el stock resultante. Así el
 * historial de cada insumo siempre explica su stock actual.
 */
import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  ne,
  type SQL,
  sql,
} from "drizzle-orm";
import type { DbOTx, Tx } from "@/db/conexion";
import {
  insumo,
  loteInsumo,
  type MotivoAjuste,
  movimientoInventario,
  producto,
  receta,
  type TipoInsumo,
  type TipoMovimiento,
  type Unidad,
  usuario,
} from "@/db/esquema";
import { contiene } from "./busqueda";
import { ErrorDeNegocio, esValorRepetido } from "./errores";

/** Datos del lote que llega con un ingreso. */
export type DatosLote = {
  /** Lo que se pagó por todo lo que llegó. */
  costoCentavos?: number | null;
  /** Cuándo llegó (por defecto, ahora). */
  entradaEn?: Date | null;
  /** Cuándo vence (por defecto, según la vida útil del insumo). */
  expiraEn?: Date | null;
};

type Movimiento = {
  insumoId: number;
  tipo: TipoMovimiento;
  /** Positivo si entra, negativo si sale. En la unidad del insumo. */
  cantidad: number;
  nota?: string | null;
  usuarioId?: string | null;
  ventaId?: number | null;
  /** Solo en ajustes. */
  motivo?: MotivoAjuste | null;
  /** Solo en ingresos. */
  lote?: DatosLote;
  /** En una salida: sacar primero de este lote (dar de baja un lote). */
  loteId?: number;
};

const DIA_MS = 86_400_000;

/**
 * Descuenta una salida de los lotes: primero el que vence antes (los que
 * no vencen, al final) y, a igual vencimiento, el más antiguo. Si los
 * lotes no alcanzan (stock anterior a los lotes), se descuenta lo que
 * haya: el stock del insumo es la verdad.
 */
async function sacarDeLotes(
  tx: Tx,
  insumoId: number,
  cantidad: number,
  primero?: number,
) {
  const lotes = await tx
    .select({ id: loteInsumo.id, restante: loteInsumo.cantidadRestante })
    .from(loteInsumo)
    .where(
      and(
        eq(loteInsumo.insumoId, insumoId),
        gt(loteInsumo.cantidadRestante, 0),
      ),
    )
    .orderBy(
      sql`${loteInsumo.id} <> ${primero ?? -1}`,
      sql`${loteInsumo.expiraEn} is null`,
      asc(loteInsumo.expiraEn),
      asc(loteInsumo.entradaEn),
      asc(loteInsumo.id),
    );
  let falta = cantidad;
  for (const l of lotes) {
    if (falta <= 0) break;
    const usa = Math.min(falta, l.restante);
    await tx
      .update(loteInsumo)
      .set({ cantidadRestante: l.restante - usa })
      .where(eq(loteInsumo.id, l.id));
    falta -= usa;
  }
}

/** Lo que vuelve sin ser compra (anulación, conteo con más): al lote más nuevo. */
async function devolverALote(
  tx: Tx,
  insumoId: number,
  cantidad: number,
  usuarioId: string | null,
) {
  const [ultimo] = await tx
    .select({ id: loteInsumo.id })
    .from(loteInsumo)
    .where(and(eq(loteInsumo.insumoId, insumoId), isNull(loteInsumo.bajaEn)))
    .orderBy(desc(loteInsumo.entradaEn), desc(loteInsumo.id))
    .limit(1);
  if (ultimo)
    await tx
      .update(loteInsumo)
      .set({
        cantidadRestante: sql`${loteInsumo.cantidadRestante} + ${cantidad}`,
      })
      .where(eq(loteInsumo.id, ultimo.id));
  else
    await tx.insert(loteInsumo).values({
      insumoId,
      cantidadInicial: cantidad,
      cantidadRestante: cantidad,
      usuarioId,
    });
}

/** Suma o resta stock y registra el movimiento. Debe ir dentro de una transacción. */
export async function moverStock(tx: Tx, m: Movimiento) {
  if (!Number.isInteger(m.cantidad) || m.cantidad === 0) {
    throw new ErrorDeNegocio(
      "La cantidad debe ser un número entero distinto de cero.",
    );
  }
  const [fila] = await tx
    .update(insumo)
    .set({ stockActual: sql`${insumo.stockActual} + ${m.cantidad}` })
    .where(
      and(
        eq(insumo.id, m.insumoId),
        gte(sql`${insumo.stockActual} + ${m.cantidad}`, 0),
      ),
    )
    .returning({
      stockActual: insumo.stockActual,
      nombre: insumo.nombre,
      vidaUtilDias: insumo.vidaUtilDias,
    });

  if (!fila) {
    const existente = await tx.query.insumo.findFirst({
      where: eq(insumo.id, m.insumoId),
    });
    if (!existente) throw new ErrorDeNegocio("El insumo no existe.");
    throw new ErrorDeNegocio(
      `No hay suficiente ${existente.nombre.toLowerCase()}: quedan ${existente.stockActual} ${existente.unidad}.`,
    );
  }

  await tx.insert(movimientoInventario).values({
    insumoId: m.insumoId,
    tipo: m.tipo,
    cantidad: m.cantidad,
    stockResultante: fila.stockActual,
    nota: m.nota || null,
    usuarioId: m.usuarioId ?? null,
    ventaId: m.ventaId ?? null,
    motivo: m.tipo === "ajuste" ? (m.motivo ?? "conteo") : null,
  });

  if (m.cantidad < 0) await sacarDeLotes(tx, m.insumoId, -m.cantidad, m.loteId);
  else if (m.tipo === "ingreso") {
    const entradaEn = m.lote?.entradaEn ?? new Date();
    const expiraEn =
      m.lote?.expiraEn ??
      (fila.vidaUtilDias
        ? new Date(entradaEn.getTime() + fila.vidaUtilDias * DIA_MS)
        : null);
    if (expiraEn && expiraEn.getTime() < entradaEn.getTime())
      throw new ErrorDeNegocio(
        "El vencimiento no puede ser antes de la entrada.",
      );
    const costo = m.lote?.costoCentavos ?? null;
    if (costo !== null && (!Number.isSafeInteger(costo) || costo < 0))
      throw new ErrorDeNegocio("El costo no puede ser negativo.");
    await tx.insert(loteInsumo).values({
      insumoId: m.insumoId,
      cantidadInicial: m.cantidad,
      cantidadRestante: m.cantidad,
      costoCentavos: costo,
      entradaEn,
      expiraEn,
      usuarioId: m.usuarioId ?? null,
    });
  } else await devolverALote(tx, m.insumoId, m.cantidad, m.usuarioId ?? null);
  return fila.stockActual;
}

export type DatosInsumo = {
  nombre: string;
  unidad: Unidad;
  tipo: TipoInsumo;
  stockMinimo: number;
  /** Lo que cabe en bodega llena. null = sin definir. */
  capacidad: number | null;
  /** Días que tarda el proveedor. null = sin definir. */
  diasEntrega?: number | null;
  /** Días que dura desde que llega. null = no vence. */
  vidaUtilDias?: number | null;
};

function validarDias(dias: number | null | undefined, que: string) {
  if (dias === null || dias === undefined) return;
  if (!Number.isInteger(dias) || dias <= 0 || dias > 3650)
    throw new ErrorDeNegocio(
      `${que} debe ser un número de días mayor que cero.`,
    );
}

function validarCapacidad(capacidad: number | null, minimo: number) {
  if (capacidad === null) return;
  if (!Number.isInteger(capacidad) || capacidad <= 0) {
    throw new ErrorDeNegocio(
      "La capacidad debe ser un número entero mayor que cero.",
    );
  }
  if (capacidad < minimo) {
    throw new ErrorDeNegocio(
      "La capacidad de bodega no puede ser menor que el stock mínimo.",
    );
  }
}

export async function crearInsumo(
  db: DbOTx,
  datos: DatosInsumo & { stockInicial: number; lote?: DatosLote },
  usuarioId: string | null,
) {
  validarCapacidad(datos.capacidad, datos.stockMinimo);
  validarDias(datos.diasEntrega, "La entrega");
  validarDias(datos.vidaUtilDias, "La vida útil");
  try {
    return await db.transaction(async (tx) => {
      const [nuevo] = await tx
        .insert(insumo)
        .values({
          nombre: datos.nombre,
          unidad: datos.unidad,
          tipo: datos.tipo,
          stockMinimo: datos.stockMinimo,
          capacidad: datos.capacidad,
          diasEntrega: datos.diasEntrega ?? null,
          vidaUtilDias: datos.vidaUtilDias ?? null,
        })
        .returning({ id: insumo.id });
      if (datos.stockInicial > 0) {
        await moverStock(tx, {
          insumoId: nuevo.id,
          tipo: "ingreso",
          cantidad: datos.stockInicial,
          nota: "Stock inicial",
          usuarioId,
          lote: datos.lote,
        });
      }
      return nuevo.id;
    });
  } catch (error) {
    if (esValorRepetido(error)) {
      throw new ErrorDeNegocio(
        `Ya existe un insumo llamado «${datos.nombre}».`,
      );
    }
    throw error;
  }
}

/** La unidad no se cambia: las recetas y el historial están en esa unidad. */
export async function editarInsumo(
  db: DbOTx,
  id: number,
  datos: {
    nombre: string;
    tipo: TipoInsumo;
    stockMinimo: number;
    capacidad: number | null;
    diasEntrega?: number | null;
    vidaUtilDias?: number | null;
    activo: boolean;
  },
) {
  validarCapacidad(datos.capacidad, datos.stockMinimo);
  validarDias(datos.diasEntrega, "La entrega");
  validarDias(datos.vidaUtilDias, "La vida útil");
  try {
    const filas = await db
      .update(insumo)
      .set(datos)
      .where(eq(insumo.id, id))
      .returning({ id: insumo.id });
    if (filas.length === 0) throw new ErrorDeNegocio("El insumo no existe.");
  } catch (error) {
    if (esValorRepetido(error)) {
      throw new ErrorDeNegocio(
        `Ya existe un insumo llamado «${datos.nombre}».`,
      );
    }
    throw error;
  }
}

/**
 * Cambia la foto del insumo (null la quita). Devuelve la URL anterior para
 * borrarla del almacenamiento después de guardar.
 */
export async function cambiarImagenInsumo(
  db: DbOTx,
  id: number,
  imagenUrl: string | null,
) {
  const [antes] = await db
    .select({ imagenUrl: insumo.imagenUrl })
    .from(insumo)
    .where(eq(insumo.id, id));
  if (!antes) throw new ErrorDeNegocio("El insumo no existe.");
  await db.update(insumo).set({ imagenUrl }).where(eq(insumo.id, id));
  return antes.imagenUrl;
}

/** Llegó mercadería. */
export async function registrarIngreso(
  db: DbOTx,
  datos: { insumoId: number; cantidad: number; nota?: string } & DatosLote,
  usuarioId: string | null,
) {
  if (datos.cantidad <= 0)
    throw new ErrorDeNegocio(
      "La cantidad que ingresa debe ser mayor que cero.",
    );
  const { costoCentavos, entradaEn, expiraEn, ...mov } = datos;
  return db.transaction((tx) =>
    moverStock(tx, {
      ...mov,
      tipo: "ingreso",
      usuarioId,
      lote: { costoCentavos, entradaEn, expiraEn },
    }),
  );
}

export const NOMBRE_MOTIVO: Record<MotivoAjuste, string> = {
  conteo: "Conteo físico",
  vencido: "Vencido",
  danado: "Dañado o derretido",
  preparacion: "Error al preparar",
  cortesia: "Cortesía",
  personal: "Consumo del personal",
  otro: "Otro",
};

/**
 * Merma: se botó, se regaló o se consumió algo fuera de una venta. Se
 * registra con su motivo para saber dónde se pierde (ver análisis).
 */
export async function registrarMerma(
  db: DbOTx,
  datos: {
    insumoId: number;
    cantidad: number;
    motivo: Exclude<MotivoAjuste, "conteo">;
    nota?: string | null;
    loteId?: number;
  },
  usuarioId: string | null,
) {
  if (!Number.isInteger(datos.cantidad) || datos.cantidad <= 0)
    throw new ErrorDeNegocio(
      "La cantidad de la merma debe ser mayor que cero.",
    );
  if (datos.motivo === "otro" && !datos.nota?.trim())
    throw new ErrorDeNegocio("Escribe qué pasó.");
  return db.transaction((tx) =>
    moverStock(tx, {
      insumoId: datos.insumoId,
      tipo: "ajuste",
      motivo: datos.motivo,
      cantidad: -datos.cantidad,
      nota: datos.nota?.trim() || NOMBRE_MOTIVO[datos.motivo],
      usuarioId,
      loteId: datos.loteId,
    }),
  );
}

/** Bota lo que queda de un lote (vencido o dañado) y lo marca dado de baja. */
export async function darDeBajaLote(
  db: DbOTx,
  loteId: number,
  motivo: "vencido" | "danado",
  usuarioId: string | null,
) {
  return db.transaction(async (tx) => {
    const [l] = await tx
      .select()
      .from(loteInsumo)
      .where(eq(loteInsumo.id, loteId));
    if (!l) throw new ErrorDeNegocio("Ese lote no existe.");
    if (l.bajaEn) throw new ErrorDeNegocio("Ese lote ya se dio de baja.");
    const [i] = await tx
      .select({ stock: insumo.stockActual })
      .from(insumo)
      .where(eq(insumo.id, l.insumoId));
    const cantidad = Math.min(l.cantidadRestante, i?.stock ?? 0);
    if (cantidad > 0)
      await moverStock(tx, {
        insumoId: l.insumoId,
        tipo: "ajuste",
        motivo,
        cantidad: -cantidad,
        nota: `${NOMBRE_MOTIVO[motivo]}: lote del ${l.entradaEn.toLocaleDateString("es-EC", { timeZone: "America/Guayaquil" })}`,
        usuarioId,
        loteId,
      });
    await tx
      .update(loteInsumo)
      .set({ bajaEn: new Date(), cantidadRestante: 0 })
      .where(eq(loteInsumo.id, loteId));
    return cantidad;
  });
}

/** Lotes con algo que queda, del que vence primero al último. */
export async function lotesDeInsumo(db: DbOTx, insumoId: number) {
  return db
    .select({
      id: loteInsumo.id,
      cantidadInicial: loteInsumo.cantidadInicial,
      cantidadRestante: loteInsumo.cantidadRestante,
      costoCentavos: loteInsumo.costoCentavos,
      entradaEn: loteInsumo.entradaEn,
      expiraEn: loteInsumo.expiraEn,
    })
    .from(loteInsumo)
    .where(
      and(
        eq(loteInsumo.insumoId, insumoId),
        gt(loteInsumo.cantidadRestante, 0),
        isNull(loteInsumo.bajaEn),
      ),
    )
    .orderBy(
      sql`${loteInsumo.expiraEn} is null`,
      asc(loteInsumo.expiraEn),
      asc(loteInsumo.entradaEn),
    );
}

/**
 * Conteo físico: se escribe lo que realmente hay y se registra la
 * diferencia como ajuste (merma, error de conteo…). El motivo es
 * obligatorio para que el historial se entienda.
 */
export async function registrarAjuste(
  db: DbOTx,
  datos: { insumoId: number; stockContado: number; nota: string },
  usuarioId: string | null,
) {
  if (!Number.isInteger(datos.stockContado) || datos.stockContado < 0) {
    throw new ErrorDeNegocio(
      "El stock contado debe ser un número entero, cero o mayor.",
    );
  }
  if (!datos.nota.trim())
    throw new ErrorDeNegocio("Escribe el motivo del ajuste.");
  return db.transaction(async (tx) => {
    const actual = await tx.query.insumo.findFirst({
      where: eq(insumo.id, datos.insumoId),
    });
    if (!actual) throw new ErrorDeNegocio("El insumo no existe.");
    const diferencia = datos.stockContado - actual.stockActual;
    if (diferencia === 0)
      throw new ErrorDeNegocio(
        "El stock contado es igual al registrado: no hay nada que ajustar.",
      );
    return moverStock(tx, {
      insumoId: datos.insumoId,
      tipo: "ajuste",
      motivo: "conteo",
      cantidad: diferencia,
      nota: datos.nota.trim(),
      usuarioId,
    });
  });
}

/** Todos los insumos, primero los que están bajo el mínimo. */
export async function listarInsumos(db: DbOTx) {
  const filas = await db
    .select({
      id: insumo.id,
      nombre: insumo.nombre,
      unidad: insumo.unidad,
      tipo: insumo.tipo,
      stockActual: insumo.stockActual,
      stockMinimo: insumo.stockMinimo,
      capacidad: insumo.capacidad,
      imagenUrl: insumo.imagenUrl,
      activo: insumo.activo,
      productosQueLoUsan: sql<number>`(select count(*) from receta r where r.insumo_id = "insumo"."id")`,
    })
    .from(insumo)
    .where(isNull(insumo.eliminadoEn))
    .orderBy(asc(insumo.nombre));
  return filas
    .map((f) => ({
      ...f,
      bajoMinimo: f.activo && f.stockActual <= f.stockMinimo,
    }))
    .sort((a, b) => Number(b.bajoMinimo) - Number(a.bajoMinimo));
}

export async function obtenerInsumo(db: DbOTx, id: number) {
  return db.query.insumo.findFirst({
    where: and(eq(insumo.id, id), isNull(insumo.eliminadoEn)),
  });
}

export async function historialDeInsumo(
  db: DbOTx,
  insumoId: number,
  limite = 50,
) {
  return db
    .select({
      id: movimientoInventario.id,
      tipo: movimientoInventario.tipo,
      cantidad: movimientoInventario.cantidad,
      stockResultante: movimientoInventario.stockResultante,
      motivo: movimientoInventario.motivo,
      nota: movimientoInventario.nota,
      ventaId: movimientoInventario.ventaId,
      creadoEn: movimientoInventario.creadoEn,
      usuario: usuario.name,
    })
    .from(movimientoInventario)
    .leftJoin(usuario, eq(usuario.id, movimientoInventario.usuarioId))
    .where(eq(movimientoInventario.insumoId, insumoId))
    .orderBy(desc(movimientoInventario.creadoEn), desc(movimientoInventario.id))
    .limit(limite);
}

/** Grupos del historial de bodega: lo que entra, lo que sale y por qué. */
export const CLASES_MOVIMIENTO = [
  "ingresos",
  "ventas",
  "mermas",
  "conteos",
] as const;
export type ClaseMovimiento = (typeof CLASES_MOVIMIENTO)[number];

const ES_AJUSTE = eq(movimientoInventario.tipo, "ajuste");
const CONDICION_CLASE: Record<ClaseMovimiento, SQL | undefined> = {
  ingresos: eq(movimientoInventario.tipo, "ingreso"),
  // Una anulación devuelve lo que salió por venta: van juntas.
  ventas: inArray(movimientoInventario.tipo, ["venta", "anulacion"]),
  mermas: and(ES_AJUSTE, ne(movimientoInventario.motivo, "conteo")),
  conteos: and(ES_AJUSTE, eq(movimientoInventario.motivo, "conteo")),
};

export const MOVIMIENTOS_POR_PAGINA = 40;

/**
 * Todos los movimientos de la bodega, del más nuevo al más viejo, con el
 * insumo y quién lo hizo. Se filtra por clase, por nombre del insumo y
 * desde una fecha; trae uno de más para saber si hay otra página.
 */
export async function historialDeBodega(
  db: DbOTx,
  f: {
    clase?: ClaseMovimiento;
    texto?: string;
    desde?: Date | null;
    pagina?: number;
  } = {},
) {
  const pagina = Math.max(1, f.pagina ?? 1);
  const filtro = and(
    f.texto ? contiene(insumo.nombre, f.texto) : undefined,
    f.desde ? gte(movimientoInventario.creadoEn, f.desde) : undefined,
  );
  const [filas, cuenta] = await Promise.all([
    db
      .select({
        id: movimientoInventario.id,
        tipo: movimientoInventario.tipo,
        cantidad: movimientoInventario.cantidad,
        stockResultante: movimientoInventario.stockResultante,
        motivo: movimientoInventario.motivo,
        nota: movimientoInventario.nota,
        ventaId: movimientoInventario.ventaId,
        creadoEn: movimientoInventario.creadoEn,
        usuario: usuario.name,
        insumoId: insumo.id,
        insumo: insumo.nombre,
        unidad: insumo.unidad,
        imagenUrl: insumo.imagenUrl,
        eliminado: isNotNull(insumo.eliminadoEn),
      })
      .from(movimientoInventario)
      .innerJoin(insumo, eq(insumo.id, movimientoInventario.insumoId))
      .leftJoin(usuario, eq(usuario.id, movimientoInventario.usuarioId))
      .where(and(filtro, f.clase ? CONDICION_CLASE[f.clase] : undefined))
      .orderBy(
        desc(movimientoInventario.creadoEn),
        desc(movimientoInventario.id),
      )
      .limit(MOVIMIENTOS_POR_PAGINA + 1)
      .offset((pagina - 1) * MOVIMIENTOS_POR_PAGINA),
    // Cuántos hay de cada clase con los demás filtros: para las pestañas.
    db
      .select({
        ingresos: sql<number>`count(*) filter (where ${CONDICION_CLASE.ingresos})`,
        ventas: sql<number>`count(*) filter (where ${CONDICION_CLASE.ventas})`,
        mermas: sql<number>`count(*) filter (where ${CONDICION_CLASE.mermas})`,
        conteos: sql<number>`count(*) filter (where ${CONDICION_CLASE.conteos})`,
      })
      .from(movimientoInventario)
      .innerJoin(insumo, eq(insumo.id, movimientoInventario.insumoId))
      .where(filtro),
  ]);
  return {
    filas: filas.slice(0, MOVIMIENTOS_POR_PAGINA),
    hayMas: filas.length > MOVIMIENTOS_POR_PAGINA,
    cuenta: cuenta[0] ?? { ingresos: 0, ventas: 0, mermas: 0, conteos: 0 },
  };
}

/**
 * Lo que cuesta cada unidad (g, ml o unidad) de cada insumo, en centavos
 * con decimales: lo pagado en los lotes de los últimos 90 días o, si no
 * hay, desde siempre. Los insumos sin ningún costo no aparecen.
 */
export async function costosPorUnidad(db: DbOTx, ahora = Date.now()) {
  const consulta = (desde?: Date) =>
    db
      .select({
        insumoId: loteInsumo.insumoId,
        costo: sql<number>`sum(${loteInsumo.costoCentavos})`,
        cantidad: sql<number>`sum(${loteInsumo.cantidadInicial})`,
      })
      .from(loteInsumo)
      .where(
        and(
          isNotNull(loteInsumo.costoCentavos),
          desde ? gte(loteInsumo.entradaEn, desde) : undefined,
        ),
      )
      .groupBy(loteInsumo.insumoId);
  const [historicos, recientes] = await Promise.all([
    consulta(),
    consulta(new Date(ahora - 90 * DIA_MS)),
  ]);
  const costos = new Map<number, number>();
  for (const c of [...historicos, ...recientes])
    if (Number(c.cantidad) > 0)
      costos.set(c.insumoId, Number(c.costo) / Number(c.cantidad));
  return costos;
}

/** Los productos cuya receta lleva este insumo (para ir a Productos). */
export async function productosQueUsan(db: DbOTx, insumoId: number) {
  return db
    .select({ id: producto.id, nombre: producto.nombre })
    .from(receta)
    .innerJoin(producto, eq(producto.id, receta.productoId))
    .where(and(eq(receta.insumoId, insumoId), eq(producto.activo, true)))
    .orderBy(asc(producto.nombre));
}

/**
 * Elimina un insumo. No se puede mientras algún producto lo lleve en su
 * receta: primero hay que quitarlo de ahí (se dice de cuáles). Sin
 * movimientos se borra del todo; con historial sale de bodega y de las
 * listas, y el historial lo sigue nombrando.
 */
export async function eliminarInsumo(
  db: DbOTx,
  id: number,
): Promise<"borrado" | "archivado"> {
  const i = await obtenerInsumo(db, id);
  if (!i) throw new ErrorDeNegocio("Ese insumo no existe.");
  const usan = await db
    .select({ nombre: producto.nombre })
    .from(receta)
    .innerJoin(producto, eq(producto.id, receta.productoId))
    .where(eq(receta.insumoId, id))
    .orderBy(asc(producto.nombre));
  if (usan.length > 0) {
    const nombres = usan.map((u) => u.nombre);
    const lista =
      nombres.length > 3
        ? `${nombres.slice(0, 3).join(", ")} y ${nombres.length - 3} más`
        : nombres.join(", ");
    throw new ErrorDeNegocio(
      `Lo llevan ${lista}. Quítalo de esas recetas (o elimina esos productos) y vuelve a intentarlo.`,
    );
  }
  const [movs] = await db
    .select({ n: sql<number>`count(*)` })
    .from(movimientoInventario)
    .where(eq(movimientoInventario.insumoId, id));
  if (Number(movs?.n) === 0) {
    await db.delete(insumo).where(eq(insumo.id, id));
    return "borrado";
  }
  // Libera el nombre para uno nuevo; el historial lo muestra así. Si ya
  // hubo otro eliminado con el mismo nombre, se distingue con el número.
  const [repetido] = await db
    .select({ id: insumo.id })
    .from(insumo)
    .where(eq(insumo.nombre, `${i.nombre} (eliminado)`));
  await db
    .update(insumo)
    .set({
      activo: false,
      eliminadoEn: new Date(),
      nombre: repetido
        ? `${i.nombre} (eliminado ${id})`
        : `${i.nombre} (eliminado)`,
    })
    .where(eq(insumo.id, id));
  return "archivado";
}
