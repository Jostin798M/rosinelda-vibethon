CREATE TABLE `texto_sitio` (
	`clave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
