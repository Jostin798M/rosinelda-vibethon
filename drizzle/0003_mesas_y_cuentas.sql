CREATE TABLE `mesa` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`activa` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `mesa_nombre_unique` ON `mesa` (`nombre`);--> statement-breakpoint
CREATE TABLE `pedido_mesa` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mesa_id` integer NOT NULL,
	`estado` text DEFAULT 'abierto' NOT NULL,
	`abierto_por` text NOT NULL,
	`venta_id` integer,
	`abierto_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`cerrado_en` integer,
	FOREIGN KEY (`mesa_id`) REFERENCES `mesa`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`abierto_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "pedido_mesa_estado_valido" CHECK("pedido_mesa"."estado" in ('abierto', 'cobrado', 'cancelado')),
	CONSTRAINT "pedido_mesa_cobrado_tiene_venta" CHECK("pedido_mesa"."estado" <> 'cobrado' or "pedido_mesa"."venta_id" is not null)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pedido_mesa_uno_abierto` ON `pedido_mesa` (`mesa_id`) WHERE "pedido_mesa"."estado" = 'abierto';--> statement-breakpoint
CREATE INDEX `pedido_mesa_estado_idx` ON `pedido_mesa` (`estado`);--> statement-breakpoint
CREATE TABLE `pedido_mesa_item` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pedido_id` integer NOT NULL,
	`producto_id` integer NOT NULL,
	`cantidad` integer NOT NULL,
	`nota` text,
	`usuario_id` text NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`pedido_id`) REFERENCES `pedido_mesa`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`producto_id`) REFERENCES `producto`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "pedido_mesa_item_cantidad_positiva" CHECK("pedido_mesa_item"."cantidad" > 0)
);
--> statement-breakpoint
CREATE INDEX `pedido_mesa_item_pedido_idx` ON `pedido_mesa_item` (`pedido_id`);