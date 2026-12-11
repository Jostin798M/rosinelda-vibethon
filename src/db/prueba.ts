/**
 * Base de datos real para pruebas de integración: un archivo SQLite
 * temporal con todas las migraciones aplicadas. Cada archivo de prueba
 * tiene la suya, así las pruebas no se pisan entre sí.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { crearDb } from "./conexion";

export async function crearDbDePrueba() {
  const carpeta = mkdtempSync(join(tmpdir(), "rosinelda-prueba-"));
  const db = crearDb(`file:${join(carpeta, "prueba.db")}`);
  await migrate(db, { migrationsFolder: "drizzle" });
  return {
    db,
    cerrar() {
      db.$client.close();
      rmSync(carpeta, { recursive: true, force: true });
    },
  };
}
