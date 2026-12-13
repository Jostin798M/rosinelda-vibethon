CREATE TABLE `recurso_sitio` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tipo` text NOT NULL,
	`url` text NOT NULL,
	`nombre` text NOT NULL,
	`bytes` integer NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "recurso_tipo_valido" CHECK("recurso_sitio"."tipo" in ('imagen', 'video'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recurso_sitio_url_unique` ON `recurso_sitio` (`url`);