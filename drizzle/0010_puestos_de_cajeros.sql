CREATE TABLE `cambio_puesto` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` text NOT NULL,
	`turno_id` integer NOT NULL,
	`desde_turno_id` integer,
	`motivo` text NOT NULL,
	`con_usuario_id` text,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`desde_turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`con_usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "cambio_puesto_motivo_valido" CHECK("cambio_puesto"."motivo" in ('entra', 'intercambio'))
);
--> statement-breakpoint
CREATE INDEX `cambio_puesto_turno_idx` ON `cambio_puesto` (`turno_id`);--> statement-breakpoint
CREATE TABLE `puesto_caja` (
	`usuario_id` text PRIMARY KEY NOT NULL,
	`turno_id` integer NOT NULL,
	`desde` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE restrict
);
