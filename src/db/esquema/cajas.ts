/**
 * Cajas (puntos de cobro), sus turnos y el efectivo que entra o sale.
 *
 * Un turno es «la caja abierta»: empieza con un fondo para dar vuelto y
 * termina con el cierre, donde se cuenta el dinero y se compara con lo
 * esperado (fondo + ventas en efectivo + entradas − salidas). Cada venta
 * queda en el turno de la caja donde se cobró; así, si el cajero se
 * cambia de caja, lo cobrado no se mezcla. Si el efectivo viaja con él,
 * se registra como traslado: sale de un turno y entra al otro.
 */
import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { usuario } from "./auth";
import { fecha, marcasDeTiempo, soloValores } from "./comun";

export const ESTADOS_TURNO = ["abierto", "cerrado"] as const;
/**
 * Revisión de un cierre que no cuadró: con visto bueno (aprobado) se
 * acepta la diferencia y nadie la paga; sin visto bueno (no_aprobado, solo
 * si faltó) se descuenta del sueldo (descuento_caja) y lo que no se
 * descuenta lo pone el local.
 */
export const REVISIONES_CIERRE = ["aprobado", "no_aprobado"] as const;
export type RevisionCierre = (typeof REVISIONES_CIERRE)[number];
export const TIPOS_MOVIMIENTO_CAJA = ["entrada", "salida"] as const;
export type TipoMovimientoCaja = (typeof TIPOS_MOVIMIENTO_CAJA)[number];

export const caja = sqliteTable("caja", {
  id: integer().primaryKey({ autoIncrement: true }),
  nombre: text().notNull().unique(),
  /** Si está pausada no se puede abrir (ni elegir en caja). */
  activa: integer({ mode: "boolean" }).notNull().default(true),
  orden: integer().notNull().default(0),
  ...marcasDeTiempo(),
});

export const turnoCaja = sqliteTable(
  "turno_caja",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    cajaId: integer()
      .notNull()
      .references(() => caja.id, { onDelete: "restrict" }),
    estado: text({ enum: ESTADOS_TURNO }).notNull().default("abierto"),
    /** Efectivo con el que empieza (para dar vuelto). */
    fondoCentavos: integer().notNull(),
    abiertoPor: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    abiertoEn: fecha().notNull(),
    cerradoPor: text().references(() => usuario.id, { onDelete: "restrict" }),
    cerradoEn: integer({ mode: "timestamp_ms" }),
    /** Al cerrar: lo que debía haber y lo que se contó. */
    esperadoCentavos: integer(),
    contadoCentavos: integer(),
    /** Conteo por denominación, en JSON: {"b20": 3, "m25": 8, …}. */
    conteo: text(),
    /** Obligatoria si el cierre no cuadra. */
    nota: text(),
    /** Si no cuadró: la revisión de administración (null = pendiente). */
    revision: text({ enum: REVISIONES_CIERRE }),
    revisadoPor: text().references(() => usuario.id, { onDelete: "restrict" }),
    revisadoEn: integer({ mode: "timestamp_ms" }),
    revisionNota: text(),
  },
  (t) => [
    // Una caja tiene a lo sumo un turno abierto.
    uniqueIndex("turno_un_abierto_por_caja")
      .on(t.cajaId)
      .where(sql`${t.estado} = 'abierto'`),
    index("turno_apertura_idx").on(t.abiertoEn),
    soloValores("turno_estado_valido", t.estado, ESTADOS_TURNO),
    check("turno_fondo_valido", sql`${t.fondoCentavos} >= 0`),
    check(
      "turno_cerrado_completo",
      sql`${t.estado} = 'abierto' or (${t.cerradoEn} is not null and ${t.esperadoCentavos} is not null and ${t.contadoCentavos} is not null)`,
    ),
  ],
);

/** Efectivo que entra o sale del cajón sin ser venta. */
export const movimientoCaja = sqliteTable(
  "movimiento_caja",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    turnoId: integer()
      .notNull()
      .references(() => turnoCaja.id, { onDelete: "restrict" }),
    tipo: text({ enum: TIPOS_MOVIMIENTO_CAJA }).notNull(),
    montoCentavos: integer().notNull(),
    motivo: text().notNull(),
    /** Traslado: el turno de la otra caja (de dónde vino o a dónde fue). */
    otroTurnoId: integer().references((): AnySQLiteColumn => turnoCaja.id, {
      onDelete: "restrict",
    }),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("movimiento_caja_turno_idx").on(t.turnoId),
    soloValores("movimiento_caja_tipo_valido", t.tipo, TIPOS_MOVIMIENTO_CAJA),
    check("movimiento_caja_monto_positivo", sql`${t.montoCentavos} > 0`),
  ],
);

/**
 * En qué caja (turno abierto) está cada cajero ahora. Regla: una persona
 * por caja y una caja por persona (una fila por persona y por turno). Al
 * cerrar la caja la fila se borra; cambiarse de caja mueve el turno
 * entero (el cajón va con su dueño), así que la fila no cambia.
 */
export const puestoCaja = sqliteTable(
  "puesto_caja",
  {
    usuarioId: text()
      .primaryKey()
      .references(() => usuario.id, { onDelete: "cascade" }),
    turnoId: integer()
      .notNull()
      .references(() => turnoCaja.id, { onDelete: "restrict" }),
    desde: fecha().notNull(),
  },
  (t) => [uniqueIndex("puesto_un_cajero_por_turno").on(t.turnoId)],
);

export const MOTIVOS_CAMBIO_PUESTO = ["entra", "intercambio"] as const;

/** Historial: quién entró a qué caja y cuándo (para el cierre). */
export const cambioPuesto = sqliteTable(
  "cambio_puesto",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    /** Turno donde entra. */
    turnoId: integer()
      .notNull()
      .references(() => turnoCaja.id, { onDelete: "restrict" }),
    /** Turno de donde viene (si venía de otra caja abierta). */
    desdeTurnoId: integer().references((): AnySQLiteColumn => turnoCaja.id, {
      onDelete: "restrict",
    }),
    motivo: text({ enum: MOTIVOS_CAMBIO_PUESTO }).notNull(),
    /** Intercambio: con quién. */
    conUsuarioId: text().references(() => usuario.id, {
      onDelete: "restrict",
    }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("cambio_puesto_turno_idx").on(t.turnoId),
    soloValores("cambio_puesto_motivo_valido", t.motivo, MOTIVOS_CAMBIO_PUESTO),
  ],
);

/**
 * Historial: un turno abierto (con su dinero, ventas y movimientos) se
 * mudó de caja. Pasa cuando un cajero se cambia «con todo»: su cajón va
 * con él. Si en la caja de destino había otro turno, se intercambian y
 * aquí quedan las dos filas, cada una con conTurnoId apuntando a la otra.
 */
export const trasladoTurno = sqliteTable(
  "traslado_turno",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    turnoId: integer()
      .notNull()
      .references(() => turnoCaja.id, { onDelete: "restrict" }),
    desdeCajaId: integer()
      .notNull()
      .references(() => caja.id, { onDelete: "restrict" }),
    haciaCajaId: integer()
      .notNull()
      .references(() => caja.id, { onDelete: "restrict" }),
    /** Intercambio: el turno que hizo el camino contrario. */
    conTurnoId: integer().references((): AnySQLiteColumn => turnoCaja.id, {
      onDelete: "restrict",
    }),
    /** Quién lo hizo. */
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("traslado_turno_turno_idx").on(t.turnoId),
    check(
      "traslado_turno_cajas_distintas",
      sql`${t.desdeCajaId} <> ${t.haciaCajaId}`,
    ),
  ],
);

/**
 * Lo que se descuenta a cada persona por un faltante sin visto bueno.
 * Una fila por persona y cierre; la suma no pasa de lo que faltó.
 */
export const descuentoCaja = sqliteTable(
  "descuento_caja",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    turnoId: integer()
      .notNull()
      .references(() => turnoCaja.id, { onDelete: "cascade" }),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    montoCentavos: integer().notNull(),
    /** Quién lo decidió (administración). */
    decididoPor: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    uniqueIndex("descuento_caja_turno_usuario").on(t.turnoId, t.usuarioId),
    index("descuento_caja_usuario_idx").on(t.usuarioId, t.creadoEn),
    check("descuento_caja_monto_positivo", sql`${t.montoCentavos} > 0`),
  ],
);
