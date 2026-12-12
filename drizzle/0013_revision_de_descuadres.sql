CREATE TABLE `descuento_caja` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`turno_id` integer NOT NULL,
	`usuario_id` text NOT NULL,
	`monto_centavos` integer NOT NULL,
	`decidido_por` text NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`turno_id`) REFERENCES `turno_caja`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`decidido_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "descuento_caja_monto_positivo" CHECK("descuento_caja"."monto_centavos" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `descuento_caja_turno_usuario` ON `descuento_caja` (`turno_id`,`usuario_id`);--> statement-breakpoint
CREATE INDEX `descuento_caja_usuario_idx` ON `descuento_caja` (`usuario_id`,`creado_en`);--> statement-breakpoint
ALTER TABLE `turno_caja` ADD `revision` text;--> statement-breakpoint
ALTER TABLE `turno_caja` ADD `revisado_por` text REFERENCES usuario(id);--> statement-breakpoint
ALTER TABLE `turno_caja` ADD `revisado_en` integer;--> statement-breakpoint
ALTER TABLE `turno_caja` ADD `revision_nota` text;