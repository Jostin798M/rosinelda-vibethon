CREATE TABLE `cuenta_bancaria` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`banco` text NOT NULL,
	`tipo` text NOT NULL,
	`numero` text NOT NULL,
	`titular` text NOT NULL,
	`identificacion` text NOT NULL,
	`correo` text,
	`activa` integer DEFAULT true NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "cuenta_bancaria_tipo_valido" CHECK("cuenta_bancaria"."tipo" in ('ahorros', 'corriente'))
);
