PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_mesa` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`capacidad` integer DEFAULT 4 NOT NULL,
	`padre_id` integer,
	`activa` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`padre_id`) REFERENCES `mesa`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "mesa_capacidad_positiva" CHECK("__new_mesa"."capacidad" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_mesa`("id", "nombre", "orden", "capacidad", "padre_id", "activa") SELECT "id", "nombre", "orden", 4, NULL, "activa" FROM `mesa`;--> statement-breakpoint
DROP TABLE `mesa`;--> statement-breakpoint
ALTER TABLE `__new_mesa` RENAME TO `mesa`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `mesa_nombre_unique` ON `mesa` (`nombre`);--> statement-breakpoint
CREATE INDEX `mesa_padre_idx` ON `mesa` (`padre_id`);--> statement-breakpoint
ALTER TABLE `pedido_mesa_item` ADD `grupo` text;