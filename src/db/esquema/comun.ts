import { sql } from "drizzle-orm";
import { type AnySQLiteColumn, check, integer } from "drizzle-orm/sqlite-core";

/** Fecha guardada como milisegundos desde 1970. La base pone la hora si no se envía. */
export const fecha = () =>
  integer({ mode: "timestamp_ms" }).default(
    sql`(cast(unixepoch('subsecond') * 1000 as integer))`,
  );

/** Columnas de auditoría que llevan casi todas las tablas. */
export const marcasDeTiempo = () => ({
  creadoEn: fecha().notNull(),
  actualizadoEn: fecha()
    .notNull()
    .$onUpdate(() => new Date()),
});

/**
 * Restricción CHECK que solo acepta los valores de una lista.
 * Los valores son constantes del código (nunca datos del usuario),
 * por eso se escriben directo en el SQL.
 */
export const soloValores = (
  nombre: string,
  columna: AnySQLiteColumn,
  valores: readonly string[],
) =>
  check(
    nombre,
    sql`${columna} in (${sql.raw(valores.map((v) => `'${v}'`).join(", "))})`,
  );
