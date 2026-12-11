-- Escrita a mano: drizzle-kit proponía recrear la tabla insumo, lo que
-- con claves foráneas activas choca con recetas y movimientos. ADD COLUMN
-- agrega las columnas sin tocar los datos existentes.
ALTER TABLE `insumo` ADD `tipo` text DEFAULT 'otro' NOT NULL CONSTRAINT "insumo_tipo_valido" CHECK("tipo" in ('helado', 'fruta', 'lacteo', 'topping', 'cafeteria', 'cocina', 'preparado', 'empaque', 'otro'));--> statement-breakpoint
ALTER TABLE `insumo` ADD `capacidad` integer CONSTRAINT "insumo_capacidad_valida" CHECK("capacidad" is null or ("capacidad" > 0 and "capacidad" >= "stock_minimo"));--> statement-breakpoint
ALTER TABLE `insumo` ADD `imagen_url` text;
