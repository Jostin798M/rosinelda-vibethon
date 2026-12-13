CREATE TABLE `cambio_bodega` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` text NOT NULL,
	`resumen` text NOT NULL,
	`copia` text NOT NULL,
	`deshecho` integer DEFAULT false NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cambio_bodega_usuario_idx` ON `cambio_bodega` (`usuario_id`,`id`);