CREATE TABLE `traslado_turno` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`turno_id` integer NOT NULL,
	`desde_caja_id` integer NOT NULL,
	`hacia_caja_id` integer NOT NULL,
	`con_turno_id` integer,
	`usuario_id` text NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`desde_caja_id`) REFERENCES `caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`hacia_caja_id`) REFERENCES `caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`con_turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "traslado_turno_cajas_distintas" CHECK("traslado_turno"."desde_caja_id" <> "traslado_turno"."hacia_caja_id")
);
--> statement-breakpoint
CREATE INDEX `traslado_turno_turno_idx` ON `traslado_turno` (`turno_id`);--> statement-breakpoint
ALTER TABLE `venta` ADD `caja_id` integer REFERENCES caja(id);--> statement-breakpoint
UPDATE `venta` SET `caja_id` = (SELECT `caja_id` FROM `turno_caja` WHERE `turno_caja`.`id` = `venta`.`turno_id`) WHERE `turno_id` IS NOT NULL;
