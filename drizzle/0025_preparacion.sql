CREATE TABLE `orden_preparacion` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dia` text NOT NULL,
	`numero` integer NOT NULL,
	`origen` text NOT NULL,
	`venta_id` integer,
	`pedido_mesa_id` integer,
	`destino` text NOT NULL,
	`platos` text NOT NULL,
	`nota` text,
	`estimado_seg` integer NOT NULL,
	`usuario_id` text,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`listo_en` integer,
	`listo_por` text,
	FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`pedido_mesa_id`) REFERENCES `pedido_mesa`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`listo_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "orden_origen_valido" CHECK("orden_preparacion"."origen" in ('caja', 'mesa')),
	CONSTRAINT "orden_estimado_positivo" CHECK("orden_preparacion"."estimado_seg" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orden_dia_numero_unico` ON `orden_preparacion` (`dia`,`numero`);--> statement-breakpoint
CREATE INDEX `orden_listo_idx` ON `orden_preparacion` (`listo_en`,`creado_en`);--> statement-breakpoint
CREATE INDEX `orden_venta_idx` ON `orden_preparacion` (`venta_id`);