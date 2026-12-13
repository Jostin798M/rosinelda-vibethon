import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import type { Db, Tx } from "@/db/conexion";
import {
  aviso,
  cambioBodega,
  insumo,
  loteInsumo,
  producto,
  promocion,
  receta,
  sesion,
  usuario,
} from "@/db/esquema";
import { puestoDe } from "./cajas";
import { eliminarProducto } from "./catalogo";
import { ErrorDeNegocio } from "./errores";
import { eliminarInsumo } from "./inventario";
import { exigirNoEsDemo, exigirOtroAdmin } from "./usuarios";

/**
 * Eliminar en bodega con red de seguridad: antes de eliminar se guarda una
 * copia exacta (fila, receta, lotes, promociones y avisos que lo nombran),
 * y «Deshacer» la devuelve tal cual. Cada persona tiene sus tres últimos
 * cambios; «Rehacer» vuelve a eliminar lo que se deshizo. Un cambio nuevo
 * después de deshacer descarta lo que quedaba por rehacer, como en
 * cualquier editor.
 */

/** Cuántos cambios se recuerdan por persona. */
export const CAMBIOS_RECORDADOS = 3;

type CopiaProducto = {
  tipo: "producto";
  fila: typeof producto.$inferSelect;
  receta: (typeof receta.$inferSelect)[];
  /** Promociones que lo nombraban (al borrarlo del todo quedan sin producto). */
  promociones: number[];
  /** Avisos de reposición (se borran con el producto). */
  avisos: (typeof aviso.$inferSelect)[];
};
type CopiaInsumo = {
  tipo: "insumo";
  fila: typeof insumo.$inferSelect;
  lotes: (typeof loteInsumo.$inferSelect)[];
};
type CopiaUsuario = {
  tipo: "usuario";
  fila: typeof usuario.$inferSelect;
};
type Copia = CopiaProducto | CopiaInsumo | CopiaUsuario;

export type Seleccion = {
  productos: number[];
  insumos: number[];
  usuarios?: string[];
};
export type Area = "bodega" | "usuarios";
const areaDe = (sel: Seleccion): Area =>
  sel.usuarios?.length ? "usuarios" : "bodega";

const nombreDe = (c: Copia) =>
  c.tipo === "usuario" ? c.fila.name : c.fila.nombre;

/**
 * Elimina un usuario sin perder historial: no entra más (queda bloqueado
 * y sin sesiones), sale de la lista y su correo queda libre para otra
 * cuenta. Las ventas y cierres que lo nombran siguen igual.
 */
async function eliminarUsuario(tx: Tx, id: string, quien: string) {
  if (id === quien)
    throw new ErrorDeNegocio("No puedes eliminar tu propia cuenta.");
  await exigirNoEsDemo(tx, id);
  const [u] = await tx.select().from(usuario).where(eq(usuario.id, id));
  if (!u || u.eliminadoEn)
    throw new ErrorDeNegocio("Ese usuario ya no existe.");
  const puesto = await puestoDe(tx, id);
  if (puesto)
    throw new ErrorDeNegocio(
      `${u.name} está atendiendo en ${puesto.caja}. Primero tiene que cerrar o salir de la caja.`,
    );
  if (u.role === "admin") await exigirOtroAdmin(tx, id);
  await tx
    .update(usuario)
    .set({
      banned: true,
      banReason: "Eliminado desde Usuarios",
      eliminadoEn: new Date(),
      email: `eliminado-${id}@rosinelda.invalid`,
    })
    .where(eq(usuario.id, id));
  await tx.delete(sesion).where(eq(sesion.userId, id));
}

/** Las fechas viajan como texto en el JSON: aquí vuelven a ser fechas. */
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
function revivir<T>(fila: T): T {
  const r = { ...fila } as Record<string, unknown>;
  for (const [k, v] of Object.entries(r))
    if (typeof v === "string" && FECHA_ISO.test(v)) r[k] = new Date(v);
  return r as T;
}

async function copiaDeProducto(tx: Tx, id: number): Promise<CopiaProducto> {
  const [fila] = await tx.select().from(producto).where(eq(producto.id, id));
  if (!fila) throw new ErrorDeNegocio("Ese producto ya no existe.");
  const [rec, promos, avs] = await Promise.all([
    tx.select().from(receta).where(eq(receta.productoId, id)),
    tx
      .select({ id: promocion.id })
      .from(promocion)
      .where(eq(promocion.productoId, id)),
    tx.select().from(aviso).where(eq(aviso.productoId, id)),
  ]);
  return {
    tipo: "producto",
    fila,
    receta: rec,
    promociones: promos.map((p) => p.id),
    avisos: avs,
  };
}

async function copiaDeInsumo(tx: Tx, id: number): Promise<CopiaInsumo> {
  const [fila] = await tx.select().from(insumo).where(eq(insumo.id, id));
  if (!fila) throw new ErrorDeNegocio("Ese insumo ya no existe.");
  const lotes = await tx
    .select()
    .from(loteInsumo)
    .where(eq(loteInsumo.insumoId, id));
  return { tipo: "insumo", fila, lotes };
}

/**
 * Elimina en una sola transacción y devuelve las copias. Primero los
 * productos: así un insumo que solo llevaban ellos queda libre para irse.
 */
async function eliminarConCopia(
  tx: Tx,
  sel: Seleccion,
  quien: string,
): Promise<Copia[]> {
  const copias: Copia[] = [];
  for (const id of sel.usuarios ?? []) {
    const [fila] = await tx.select().from(usuario).where(eq(usuario.id, id));
    if (!fila) throw new ErrorDeNegocio("Ese usuario ya no existe.");
    copias.push({ tipo: "usuario", fila });
    await eliminarUsuario(tx, id, quien);
  }
  for (const id of sel.productos) {
    copias.push(await copiaDeProducto(tx, id));
    await eliminarProducto(tx, id);
  }
  for (const id of sel.insumos) {
    copias.push(await copiaDeInsumo(tx, id));
    await eliminarInsumo(tx, id);
  }
  return copias;
}

/** Devuelve lo eliminado tal cual estaba. Al revés: insumos y luego productos. */
async function restaurar(tx: Tx, copias: Copia[]) {
  for (const c of [...copias].reverse()) {
    if (c.tipo === "usuario") {
      const fila = revivir(c.fila);
      const [otro] = await tx
        .select({ id: usuario.id })
        .from(usuario)
        .where(and(eq(usuario.email, fila.email), ne(usuario.id, fila.id)));
      if (otro)
        throw new ErrorDeNegocio(
          `Ya hay otra cuenta con el correo ${fila.email}. Cámbiale el correo y vuelve a intentarlo.`,
        );
      await tx.update(usuario).set(fila).where(eq(usuario.id, fila.id));
      continue;
    }
    if (c.tipo === "insumo") {
      const fila = revivir(c.fila);
      const [otro] = await tx
        .select({ id: insumo.id })
        .from(insumo)
        .where(and(eq(insumo.nombre, fila.nombre), ne(insumo.id, fila.id)));
      if (otro)
        throw new ErrorDeNegocio(
          `Ya hay otro insumo llamado «${fila.nombre}». Cámbiale el nombre y vuelve a intentarlo.`,
        );
      const [existe] = await tx
        .select({ id: insumo.id })
        .from(insumo)
        .where(eq(insumo.id, fila.id));
      if (existe)
        await tx.update(insumo).set(fila).where(eq(insumo.id, fila.id));
      else await tx.insert(insumo).values(fila);
      for (const l of c.lotes)
        await tx.insert(loteInsumo).values(revivir(l)).onConflictDoNothing();
    } else {
      const fila = revivir(c.fila);
      const [otro] = await tx
        .select({ id: producto.id })
        .from(producto)
        .where(and(eq(producto.slug, fila.slug), ne(producto.id, fila.id)));
      if (otro)
        throw new ErrorDeNegocio(
          `Ya hay otro producto con el nombre de «${fila.nombre}». Cámbiale el nombre y vuelve a intentarlo.`,
        );
      const [existe] = await tx
        .select({ id: producto.id })
        .from(producto)
        .where(eq(producto.id, fila.id));
      if (existe)
        await tx.update(producto).set(fila).where(eq(producto.id, fila.id));
      else await tx.insert(producto).values(fila);
      await tx.delete(receta).where(eq(receta.productoId, fila.id));
      for (const r of c.receta) await tx.insert(receta).values(revivir(r));
      if (c.promociones.length > 0)
        await tx
          .update(promocion)
          .set({ productoId: fila.id })
          .where(inArray(promocion.id, c.promociones));
      for (const a of c.avisos)
        await tx.insert(aviso).values(revivir(a)).onConflictDoNothing();
    }
  }
}

function resumir(copias: Copia[]) {
  const nombre = nombreDe;
  const [primero] = copias;
  if (!primero) return "Eliminar";
  return copias.length === 1
    ? `Eliminar ${nombre(primero)}`
    : `Eliminar ${nombre(primero)} y ${copias.length - 1} más`;
}

/**
 * Elimina lo seleccionado y lo deja listo para deshacer. Descarta lo que
 * quedaba por rehacer y se queda con los tres últimos cambios.
 */
export async function eliminarConDeshacer(
  db: Db,
  usuarioId: string,
  sel: Seleccion,
) {
  if (
    sel.productos.length + sel.insumos.length + (sel.usuarios?.length ?? 0) ===
    0
  )
    throw new ErrorDeNegocio("No elegiste nada para eliminar.");
  const area = areaDe(sel);
  return db.transaction(async (tx) => {
    const copias = await eliminarConCopia(tx, sel, usuarioId);
    await tx
      .delete(cambioBodega)
      .where(
        and(
          eq(cambioBodega.usuarioId, usuarioId),
          eq(cambioBodega.area, area),
          eq(cambioBodega.deshecho, true),
        ),
      );
    const resumen = resumir(copias);
    await tx
      .insert(cambioBodega)
      .values({ usuarioId, area, resumen, copia: copias, deshecho: false });
    const viejos = await tx
      .select({ id: cambioBodega.id })
      .from(cambioBodega)
      .where(
        and(eq(cambioBodega.usuarioId, usuarioId), eq(cambioBodega.area, area)),
      )
      .orderBy(desc(cambioBodega.id))
      .offset(CAMBIOS_RECORDADOS)
      .limit(100);
    if (viejos.length > 0)
      await tx.delete(cambioBodega).where(
        inArray(
          cambioBodega.id,
          viejos.map((v) => v.id),
        ),
      );
    return { resumen, cuantos: copias.length };
  });
}

/** Qué se puede deshacer y rehacer ahora (para los botones). */
export async function estadoDeshacer(
  db: Db,
  usuarioId: string,
  area: Area = "bodega",
) {
  const filas = await db
    .select({
      id: cambioBodega.id,
      resumen: cambioBodega.resumen,
      deshecho: cambioBodega.deshecho,
    })
    .from(cambioBodega)
    .where(
      and(eq(cambioBodega.usuarioId, usuarioId), eq(cambioBodega.area, area)),
    )
    .orderBy(asc(cambioBodega.id));
  const hechos = filas.filter((f) => !f.deshecho);
  const deshechos = filas.filter((f) => f.deshecho);
  return {
    deshacer: hechos.at(-1)?.resumen ?? null,
    rehacer: deshechos[0]?.resumen ?? null,
    pendientes: hechos.length,
  };
}

/** Lo que pide permiso un cambio: catálogo para productos, bodega para insumos. */
export function tiposDelCambio(copia: unknown) {
  const copias = copia as Copia[];
  return {
    productos: copias.some((c) => c.tipo === "producto"),
    insumos: copias.some((c) => c.tipo === "insumo"),
    usuarios: copias.some((c) => c.tipo === "usuario"),
  };
}

/** El último cambio hecho (para deshacer) o el primero deshecho (para rehacer). */
export async function siguienteCambio(
  db: Db,
  usuarioId: string,
  para: "deshacer" | "rehacer",
  area: Area = "bodega",
) {
  const [c] = await db
    .select()
    .from(cambioBodega)
    .where(
      and(
        eq(cambioBodega.usuarioId, usuarioId),
        eq(cambioBodega.area, area),
        eq(cambioBodega.deshecho, para === "rehacer"),
      ),
    )
    .orderBy(para === "deshacer" ? desc(cambioBodega.id) : asc(cambioBodega.id))
    .limit(1);
  return c ?? null;
}

/** Deshace el último cambio: devuelve lo eliminado. */
export async function deshacer(
  db: Db,
  usuarioId: string,
  area: Area = "bodega",
) {
  const c = await siguienteCambio(db, usuarioId, "deshacer", area);
  if (!c) throw new ErrorDeNegocio("No hay nada que deshacer.");
  await db.transaction(async (tx) => {
    await restaurar(tx, c.copia as Copia[]);
    await tx
      .update(cambioBodega)
      .set({ deshecho: true })
      .where(eq(cambioBodega.id, c.id));
  });
  return c.resumen;
}

/** Rehace lo último deshecho: lo vuelve a eliminar, con una copia nueva. */
export async function rehacer(
  db: Db,
  usuarioId: string,
  area: Area = "bodega",
) {
  const c = await siguienteCambio(db, usuarioId, "rehacer", area);
  if (!c) throw new ErrorDeNegocio("No hay nada que rehacer.");
  const antes = c.copia as Copia[];
  await db.transaction(async (tx) => {
    const copias = await eliminarConCopia(
      tx,
      {
        productos: antes.flatMap((x) =>
          x.tipo === "producto" ? [x.fila.id] : [],
        ),
        insumos: antes.flatMap((x) => (x.tipo === "insumo" ? [x.fila.id] : [])),
        usuarios: antes.flatMap((x) =>
          x.tipo === "usuario" ? [x.fila.id] : [],
        ),
      },
      usuarioId,
    );
    await tx
      .update(cambioBodega)
      .set({ deshecho: false, copia: copias })
      .where(eq(cambioBodega.id, c.id));
  });
  return c.resumen;
}
