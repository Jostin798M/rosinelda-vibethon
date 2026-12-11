PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_promocion` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text,
	`etiqueta` text,
	`tipo` text DEFAULT 'precio' NOT NULL,
	`producto_id` integer,
	`categoria_id` integer,
	`precio_promo_centavos` integer,
	`descuento_bp` integer,
	`dias` text,
	`imagen_url` text,
	`inicia_en` integer NOT NULL,
	`termina_en` integer,
	`activa` integer DEFAULT true NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`producto_id`) REFERENCES `producto`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`categoria_id`) REFERENCES `categoria`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "promocion_tipo_valido" CHECK("__new_promocion"."tipo" in ('precio', 'porcentaje')),
	CONSTRAINT "promocion_valor_segun_tipo" CHECK(("__new_promocion"."tipo" = 'precio' and "__new_promocion"."precio_promo_centavos" > 0 and "__new_promocion"."producto_id" is not null) or ("__new_promocion"."tipo" = 'porcentaje' and "__new_promocion"."descuento_bp" > 0 and "__new_promocion"."descuento_bp" < 10000) or "__new_promocion"."activa" = 0),
	CONSTRAINT "promocion_fechas_validas" CHECK("__new_promocion"."termina_en" is null or "__new_promocion"."termina_en" > "__new_promocion"."inicia_en")
);
--> statement-breakpoint
INSERT INTO `__new_promocion`("id", "titulo", "descripcion", "etiqueta", "producto_id", "precio_promo_centavos", "imagen_url", "inicia_en", "termina_en", "activa", "orden", "creado_en", "actualizado_en") SELECT "id", "titulo", "descripcion", "etiqueta", "producto_id", "precio_promo_centavos", "imagen_url", "inicia_en", "termina_en", "activa", "orden", "creado_en", "actualizado_en" FROM `promocion`;--> statement-breakpoint
DROP TABLE `promocion`;--> statement-breakpoint
ALTER TABLE `__new_promocion` RENAME TO `promocion`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `promocion_vigencia_idx` ON `promocion` (`activa`,`inicia_en`);--> statement-breakpoint
ALTER TABLE `venta_detalle` ADD `promocion_titulo` text;--> statement-breakpoint
ALTER TABLE `venta_detalle` ADD `precio_normal_centavos` integer;