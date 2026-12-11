/**
 * Inventario: insumos y sus movimientos.
 *
 * Regla de oro: el stock nunca se cambia directamente. Todo pasa por
 * `moverStock`, que en una sola instrucción suma o resta y comprueba que
 * no quede negativo, y deja un movimiento con el stock resultante. Así el
 * historial de cada insumo siempre explica su stock actual.
 */
import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import type { DbOTx, Tx } from "@/db/conexion";
import {
  insumo,
  movimientoInventario,
  type TipoInsumo,
  type TipoMovimiento,
  type Unidad,
  usuario,
} from "@/db/esquema";
import { ErrorDeNegocio, esValorRepetido } from "./errores";

type Movimiento = {
  insumoId: number;
  tipo: TipoMovimiento;
  /** Positivo si entra, negativo si sale. En la unidad del insumo. */
  cantidad: number;
  nota?: string | null;
  usuarioId?: string | null;
  ventaId?: number | null;
};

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
    .returning({ stockActual: insumo.stockActual, nombre: insumo.nombre });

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
  });
  return fila.stockActual;
}

export type DatosInsumo = {
  nombre: string;
  unidad: Unidad;
  tipo: TipoInsumo;
  stockMinimo: number;
  /** Lo que cabe en bodega llena. null = sin definir. */
  capacidad: number | null;
};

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
  datos: DatosInsumo & { stockInicial: number },
  usuarioId: string | null,
) {
  validarCapacidad(datos.capacidad, datos.stockMinimo);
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
        })
        .returning({ id: insumo.id });
      if (datos.stockInicial > 0) {
        await moverStock(tx, {
          insumoId: nuevo.id,
          tipo: "ingreso",
          cantidad: datos.stockInicial,
          nota: "Stock inicial",
          usuarioId,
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
    activo: boolean;
  },
) {
  validarCapacidad(datos.capacidad, datos.stockMinimo);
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
  datos: { insumoId: number; cantidad: number; nota?: string },
  usuarioId: string | null,
) {
  if (datos.cantidad <= 0)
    throw new ErrorDeNegocio(
      "La cantidad que ingresa debe ser mayor que cero.",
    );
  return db.transaction((tx) =>
    moverStock(tx, { ...datos, tipo: "ingreso", usuarioId }),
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
    .orderBy(asc(insumo.nombre));
  return filas
    .map((f) => ({
      ...f,
      bajoMinimo: f.activo && f.stockActual <= f.stockMinimo,
    }))
    .sort((a, b) => Number(b.bajoMinimo) - Number(a.bajoMinimo));
}

export async function obtenerInsumo(db: DbOTx, id: number) {
  return db.query.insumo.findFirst({ where: eq(insumo.id, id) });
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
