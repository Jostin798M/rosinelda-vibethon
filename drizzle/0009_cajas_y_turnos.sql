CREATE TABLE `caja` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `caja_nombre_unique` ON `caja` (`nombre`);--> statement-breakpoint
CREATE TABLE `movimiento_caja` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`turno_id` integer NOT NULL,
	`tipo` text NOT NULL,
	`monto_centavos` integer NOT NULL,
	`motivo` text NOT NULL,
	`otro_turno_id` integer,
	`usuario_id` text NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`otro_turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "movimiento_caja_tipo_valido" CHECK("movimiento_caja"."tipo" in ('entrada', 'salida')),
	CONSTRAINT "movimiento_caja_monto_positivo" CHECK("movimiento_caja"."monto_centavos" > 0)
);
--> statement-breakpoint
CREATE INDEX `movimiento_caja_turno_idx` ON `movimiento_caja` (`turno_id`);--> statement-breakpoint
CREATE TABLE `turno_caja` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`caja_id` integer NOT NULL,
	`estado` text DEFAULT 'abierto' NOT NULL,
	`fondo_centavos` integer NOT NULL,
	`abierto_por` text NOT NULL,
	`abierto_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`cerrado_por` text,
	`cerrado_en` integer,
	`esperado_centavos` integer,
	`contado_centavos` integer,
	`conteo` text,
	`nota` text,
	FOREIGN KEY (`caja_id`) REFERENCES `caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`abierto_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`cerrado_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "turno_estado_valido" CHECK("turno_caja"."estado" in ('abierto', 'cerrado')),
	CONSTRAINT "turno_fondo_valido" CHECK("turno_caja"."fondo_centavos" >= 0),
	CONSTRAINT "turno_cerrado_completo" CHECK("turno_caja"."estado" = 'abierto' or ("turno_caja"."cerrado_en" is not null and "turno_caja"."esperado_centavos" is not null and "turno_caja"."contado_centavos" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `turno_un_abierto_por_caja` ON `turno_caja` (`caja_id`) WHERE "turno_caja"."estado" = 'abierto';--> statement-breakpoint
CREATE INDEX `turno_apertura_idx` ON `turno_caja` (`abierto_en`);--> statement-breakpoint
ALTER TABLE `venta` ADD `turno_id` integer REFERENCES turno_caja(id);--> statement-breakpoint
CREATE INDEX `venta_turno_idx` ON `venta` (`turno_id`);