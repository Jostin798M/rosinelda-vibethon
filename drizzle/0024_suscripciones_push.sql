CREATE TABLE `suscripcion_push` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` text NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `suscripcion_push_endpoint_unique` ON `suscripcion_push` (`endpoint`);--> statement-breakpoint
CREATE INDEX `suscripcion_push_usuario_idx` ON `suscripcion_push` (`usuario_id`);