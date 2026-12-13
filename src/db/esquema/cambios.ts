import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { usuario } from "./auth";
import { fecha } from "./comun";

/**
 * Cambios que se pueden deshacer: eliminar productos e insumos (Bodega)
 * y usuarios (Usuarios). Guarda una copia exacta de lo eliminado (filas, receta,
 * lotes) para devolverlo tal cual. Se guardan los tres últimos de cada
 * persona; los más viejos se borran.
 */
export const cambioBodega = sqliteTable(
  "cambio_bodega",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    /** Dónde se hizo: cada sección tiene su propio deshacer. */
    area: text({ enum: ["bodega", "usuarios"] })
      .notNull()
      .default("bodega"),
    /** Lo que se muestra: «Eliminar Copa Mix y 2 más». */
    resumen: text().notNull(),
    /** Copia de lo eliminado (JSON, ver datos/deshacer.ts). */
    copia: text({ mode: "json" }).notNull(),
    /** true = está deshecho (se puede rehacer). */
    deshecho: integer({ mode: "boolean" }).notNull().default(false),
    creadoEn: fecha().notNull(),
  },
  (t) => [index("cambio_bodega_usuario_idx").on(t.usuarioId, t.id)],
);
