import { type SQL, sql } from "drizzle-orm";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";

/**
 * «La columna contiene este texto», tal cual: % y _ que escriba la persona
 * se buscan como letras, no como comodines. El valor va como parámetro.
 */
export function contiene(columna: AnySQLiteColumn, texto: string): SQL {
  const literal = texto.replace(/[\\%_]/g, (c) => `\\${c}`);
  return sql`${columna} like ${`%${literal}%`} escape '\\'`;
}
