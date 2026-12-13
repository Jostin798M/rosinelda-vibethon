/**
 * Contenido del sitio público que se administra desde el panel:
 * promociones, publicaciones de redes sociales y datos del local.
 *
 * Las publicaciones de redes se guardan en nuestra base (imagen en Vercel
 * Blob, texto y enlace a la publicación original). El sitio no consulta
 * las APIs de Instagram o Facebook: las bases piden que todos los datos
 * salgan del backend propio.
 */
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { categoria, producto } from "./catalogo";
import { fecha, marcasDeTiempo, soloValores } from "./comun";

export const TIPOS_PROMOCION = ["precio", "porcentaje"] as const;

export const promocion = sqliteTable(
  "promocion",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    titulo: text().notNull(),
    descripcion: text(),
    /** Texto corto que destaca la promoción: «2x1», «-20 %». */
    etiqueta: text(),
    /**
     * precio: «precioPromoCentavos» para un producto.
     * porcentaje: «descuentoBp» para un producto o toda una categoría.
     */
    tipo: text({ enum: TIPOS_PROMOCION }).notNull().default("precio"),
    productoId: integer().references(() => producto.id, {
      onDelete: "set null",
    }),
    categoriaId: integer().references(() => categoria.id, {
      onDelete: "set null",
    }),
    precioPromoCentavos: integer(),
    /** Puntos básicos: 1500 = 15 %. */
    descuentoBp: integer(),
    /** Días de la semana en que vale, «0,6» (0 = domingo). Vacío = todos. */
    dias: text(),
    imagenUrl: text(),
    iniciaEn: integer({ mode: "timestamp_ms" }).notNull(),
    /** Vacío = sin fecha de fin. */
    terminaEn: integer({ mode: "timestamp_ms" }),
    activa: integer({ mode: "boolean" }).notNull().default(true),
    orden: integer().notNull().default(0),
    ...marcasDeTiempo(),
  },
  (t) => [
    index("promocion_vigencia_idx").on(t.activa, t.iniciaEn),
    soloValores("promocion_tipo_valido", t.tipo, TIPOS_PROMOCION),
    check(
      "promocion_valor_segun_tipo",
      sql`(${t.tipo} = 'precio' and ${t.precioPromoCentavos} > 0 and ${t.productoId} is not null) or (${t.tipo} = 'porcentaje' and ${t.descuentoBp} > 0 and ${t.descuentoBp} < 10000) or ${t.activa} = 0`,
    ),
    check(
      "promocion_fechas_validas",
      sql`${t.terminaEn} is null or ${t.terminaEn} > ${t.iniciaEn}`,
    ),
  ],
);

export const REDES = ["instagram", "facebook", "tiktok"] as const;
/**
 * Qué es la publicación. Se valida en la app (sin CHECK, para no
 * reconstruir la tabla al agregarlo).
 */
export const TIPOS_PUBLICACION = [
  "foto",
  "video",
  "galeria",
  "historia",
] as const;
export type TipoPublicacion = (typeof TIPOS_PUBLICACION)[number];
/** Fotos de una galería, contando la primera. */
export const MAXIMO_FOTOS_GALERIA = 6;
/** Cuántas publicaciones (las más recientes activas) salen en el sitio. */
export const PUBLICACIONES_EN_SITIO = 12;
export type Red = (typeof REDES)[number];

export const publicacionRed = sqliteTable(
  "publicacion_red",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    red: text({ enum: REDES }).notNull(),
    /** Enlace a la publicación original. */
    url: text().notNull(),
    imagenUrl: text().notNull(),
    tipo: text({ enum: TIPOS_PUBLICACION }).notNull().default("foto"),
    /** Las demás fotos de una galería (la primera es `imagenUrl`). */
    imagenes: text({ mode: "json" }).$type<string[]>(),
    texto: text(),
    publicadaEn: integer({ mode: "timestamp_ms" }).notNull(),
    activa: integer({ mode: "boolean" }).notNull().default(true),
    orden: integer().notNull().default(0),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("publicacion_activa_idx").on(t.activa, t.publicadaEn),
    soloValores("publicacion_red_valida", t.red, REDES),
  ],
);

/** Datos del local y parámetros. Siempre una sola fila (id = 1). */
export const ajusteLocal = sqliteTable(
  "ajuste_local",
  {
    id: integer().primaryKey().default(1),
    nombre: text().notNull(),
    eslogan: text(),
    direccion: text().notNull(),
    referencia: text(),
    ciudad: text().notNull(),
    telefono: text(),
    whatsapp: text(),
    correo: text(),
    /** Ej.: «Lunes a domingo, 09:00 a 19:45». */
    horario: text(),
    /** Texto que se busca en el mapa (nombre del local + dirección). */
    mapaConsulta: text(),
    latitud: real(),
    longitud: real(),
    facebookUrl: text(),
    instagramUrl: text(),
    tiktokUrl: text(),
    /** Tarifa de IVA en puntos básicos: 1500 = 15 %. Configurable. */
    ivaBp: integer().notNull().default(1500),
    /** Datos de facturación de demostración (ficticios). */
    razonSocial: text().notNull(),
    ruc: text().notNull(),
    establecimiento: text().notNull().default("001"),
    puntoEmision: text().notNull().default("001"),
    ...marcasDeTiempo(),
  },
  (t) => [
    check("ajuste_una_fila", sql`${t.id} = 1`),
    check("ajuste_iva_valido", sql`${t.ivaBp} between 0 and 10000`),
  ],
);

export const TIPOS_CUENTA_BANCARIA = ["ahorros", "corriente"] as const;

/**
 * Cuentas del local para recibir transferencias. Las administra
 * administración; caja las ve al cobrar para dárselas al cliente.
 * El banco se guarda como slug (ver src/lib/bancos.ts).
 */
export const cuentaBancaria = sqliteTable(
  "cuenta_bancaria",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    banco: text().notNull(),
    tipo: text({ enum: TIPOS_CUENTA_BANCARIA }).notNull(),
    numero: text().notNull(),
    titular: text().notNull(),
    identificacion: text().notNull(),
    correo: text(),
    /** Si está pausada no se muestra en caja. */
    activa: integer({ mode: "boolean" }).notNull().default(true),
    orden: integer().notNull().default(0),
    ...marcasDeTiempo(),
  },
  (t) => [
    soloValores("cuenta_bancaria_tipo_valido", t.tipo, TIPOS_CUENTA_BANCARIA),
  ],
);

/**
 * Textos del sitio público que administración puede cambiar desde
 * Ajustes (portada, «Nosotros», cinta, políticas). Solo se guarda lo que
 * se cambió: si una clave no está, se usa el texto original del código
 * (ver datos/textos-sitio.ts).
 */
export const textoSitio = sqliteTable("texto_sitio", {
  clave: text().primaryKey(),
  valor: text().notNull(),
  actualizadoEn: fecha()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const TIPOS_RECURSO = ["imagen", "video"] as const;
export type TipoRecurso = (typeof TIPOS_RECURSO)[number];

/**
 * Imágenes y videos que administración sube para el sitio (en Vercel
 * Blob, bajo subidas/sitio/). Es la «biblioteca» desde la que se eligen
 * el video de la portada, las fotos de «Nosotros», etc. Lo que se usa en
 * cada lugar se guarda en texto_sitio como «medio.<lugar>» = url.
 */
export const recursoSitio = sqliteTable(
  "recurso_sitio",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    tipo: text({ enum: TIPOS_RECURSO }).notNull(),
    url: text().notNull().unique(),
    nombre: text().notNull(),
    bytes: integer().notNull(),
    creadoEn: fecha().notNull(),
  },
  (t) => [soloValores("recurso_tipo_valido", t.tipo, TIPOS_RECURSO)],
);
