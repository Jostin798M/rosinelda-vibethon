PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_aviso` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tipo` text NOT NULL,
	`titulo` text NOT NULL,
	`detalle` text,
	`enlace` text,
	`diferencia_centavos` integer,
	`turno_id` integer,
	`producto_id` integer,
	`veces` integer DEFAULT 1 NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`visto_en` integer,
	`visto_por` text,
	FOREIGN KEY (`turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`producto_id`) REFERENCES `producto`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`visto_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "aviso_tipo_valido" CHECK("__new_aviso"."tipo" in ('descuadre', 'reposicion', 'quitado'))
);
--> statement-breakpoint
INSERT INTO `__new_aviso`("id", "tipo", "titulo", "detalle", "enlace", "diferencia_centavos", "turno_id", "producto_id", "veces", "creado_en", "visto_en", "visto_por") SELECT "id", "tipo", "titulo", "detalle", "enlace", "diferencia_centavos", "turno_id", "producto_id", "veces", "creado_en", "visto_en", "visto_por" FROM `aviso`;--> statement-breakpoint
DROP TABLE `aviso`;--> statement-breakpoint
ALTER TABLE `__new_aviso` RENAME TO `aviso`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `aviso_pendiente_idx` ON `aviso` (`visto_en`,`creado_en`);