ALTER TABLE `receta` ADD `basico` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `receta` SET `basico` = 1 WHERE `insumo_id` IN (SELECT `id` FROM `insumo` WHERE `tipo` IN ('helado', 'preparado', 'cafeteria') OR lower(`nombre`) LIKE 'mezcla para%' OR lower(`nombre`) LIKE 'pan de molde%');
