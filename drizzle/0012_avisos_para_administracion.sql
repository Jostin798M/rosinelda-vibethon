CREATE TABLE `aviso` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tipo` text NOT NULL,
	`titulo` text NOT NULL,
	`detalle` text,
	`enlace` text,
	`diferencia_centavos` integer,
	`turno_id` integer,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`visto_en` integer,
	`visto_por` text,
	FOREIGN KEY (`turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`visto_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "aviso_tipo_valido" CHECK("aviso"."tipo" in ('descuadre'))
);
--> statement-breakpoint
CREATE INDEX `aviso_pendiente_idx` ON `aviso` (`visto_en`,`creado_en`);