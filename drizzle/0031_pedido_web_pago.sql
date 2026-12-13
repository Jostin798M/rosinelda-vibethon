PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_pedido_web` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`clave` text NOT NULL,
	`estado` text DEFAULT 'recibido' NOT NULL,
	`entrega` text NOT NULL,
	`programada_para` integer,
	`metodo_pago` text DEFAULT 'tarjeta' NOT NULL,
	`nombre` text NOT NULL,
	`telefono` text NOT NULL,
	`direccion` text,
	`referencia` text,
	`ubicacion` text,
	`nota` text,
	`lineas` text NOT NULL,
	`total_centavos` integer NOT NULL,
	`venta_id` integer,
	`motivo_rechazo` text,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`atendido_en` integer,
	`atendido_por` text,
	FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`atendido_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "pedido_web_estado_valido" CHECK("__new_pedido_web"."estado" in ('recibido', 'cobrado', 'rechazado')),
	CONSTRAINT "pedido_web_entrega_valida" CHECK("__new_pedido_web"."entrega" in ('retiro', 'domicilio')),
	CONSTRAINT "pedido_web_pago_valido" CHECK("__new_pedido_web"."metodo_pago" in ('tarjeta', 'transferencia')),
	CONSTRAINT "pedido_web_total_positivo" CHECK("__new_pedido_web"."total_centavos" > 0),
	CONSTRAINT "pedido_web_lineas_json" CHECK(json_valid("__new_pedido_web"."lineas")),
	CONSTRAINT "pedido_web_direccion" CHECK("__new_pedido_web"."entrega" <> 'domicilio' or length(trim("__new_pedido_web"."direccion")) > 0),
	CONSTRAINT "pedido_web_cobrado_con_venta" CHECK("__new_pedido_web"."estado" <> 'cobrado' or "__new_pedido_web"."venta_id" is not null),
	CONSTRAINT "pedido_web_rechazo_con_motivo" CHECK("__new_pedido_web"."estado" <> 'rechazado' or length(trim("__new_pedido_web"."motivo_rechazo")) > 0)
);
--> statement-breakpoint
INSERT INTO `__new_pedido_web`("id", "clave", "estado", "entrega", "programada_para", "nombre", "telefono", "direccion", "referencia", "ubicacion", "nota", "lineas", "total_centavos", "venta_id", "motivo_rechazo", "creado_en", "atendido_en", "atendido_por") SELECT "id", "clave", "estado", "entrega", "programada_para", "nombre", "telefono", "direccion", "referencia", "ubicacion", "nota", "lineas", "total_centavos", "venta_id", "motivo_rechazo", "creado_en", "atendido_en", "atendido_por" FROM `pedido_web`;--> statement-breakpoint
DROP TABLE `pedido_web`;--> statement-breakpoint
ALTER TABLE `__new_pedido_web` RENAME TO `pedido_web`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `pedido_web_clave_unica` ON `pedido_web` (`clave`);--> statement-breakpoint
CREATE UNIQUE INDEX `pedido_web_venta_unica` ON `pedido_web` (`venta_id`);--> statement-breakpoint
CREATE INDEX `pedido_web_estado_idx` ON `pedido_web` (`estado`,`creado_en`);--> statement-breakpoint
CREATE INDEX `pedido_web_telefono_idx` ON `pedido_web` (`telefono`,`creado_en`);