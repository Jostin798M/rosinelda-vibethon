/**
 * Crea una conexión a la base. No depende de Next.js, así que la usan
 * también los scripts (semilla) y las pruebas, cada una con su propia base.
 *
 * - En producción: la base de Turso (libsql://…) con su token.
 * - En desarrollo: un archivo local (file:local.db) o `turso dev`.
 */
import { drizzle } from "drizzle-orm/libsql";
import * as esquema from "./esquema";

export function crearDb(url: string, authToken?: string) {
  const db = drizzle({
    connection: { url, authToken },
    schema: esquema,
    casing: "snake_case",
  });
  return db;
}

export type Db = ReturnType<typeof crearDb>;
/** Una transacción abierta: se usa igual que `Db`. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Cualquiera de los dos: los servicios aceptan ambos. */
export type DbOTx = Db | Tx;

export function urlDesdeEntorno() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error(
      "Falta TURSO_DATABASE_URL. Copia .env.example a .env.local y completa los valores.",
    );
  }
  return { url, authToken: process.env.TURSO_AUTH_TOKEN || undefined };
}
