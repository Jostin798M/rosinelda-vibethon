CREATE TABLE `lote_insumo` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`insumo_id` integer NOT NULL,
	`cantidad_inicial` integer NOT NULL,
	`cantidad_restante` integer NOT NULL,
	`costo_centavos` integer,
	`entrada_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`expira_en` integer,
	`baja_en` integer,
	`usuario_id` text,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`insumo_id`) REFERENCES `insumo`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "lote_inicial_positivo" CHECK("lote_insumo"."cantidad_inicial" > 0),
	CONSTRAINT "lote_restante_no_negativo" CHECK("lote_insumo"."cantidad_restante" >= 0),
	CONSTRAINT "lote_costo_no_negativo" CHECK("lote_insumo"."costo_centavos" is null or "lote_insumo"."costo_centavos" >= 0)
);
--> statement-breakpoint
CREATE INDEX `lote_insumo_restante_idx` ON `lote_insumo` (`insumo_id`,`expira_en`);--> statement-breakpoint
ALTER TABLE `insumo` ADD `dias_entrega` integer;--> statement-breakpoint
ALTER TABLE `insumo` ADD `vida_util_dias` integer;--> statement-breakpoint
ALTER TABLE `movimiento_inventario` ADD `motivo` text;--> statement-breakpoint
INSERT INTO `lote_insumo` (`insumo_id`, `cantidad_inicial`, `cantidad_restante`) SELECT `id`, `stock_actual`, `stock_actual` FROM `insumo` WHERE `stock_actual` > 0;--> statement-breakpoint
UPDATE `movimiento_inventario` SET `motivo` = 'conteo' WHERE `tipo` = 'ajuste';
