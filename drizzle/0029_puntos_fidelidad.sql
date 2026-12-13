ALTER TABLE `venta` ADD `canje_puntos` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `venta_cliente_idx` ON `venta` (`cliente_id`,`estado`);