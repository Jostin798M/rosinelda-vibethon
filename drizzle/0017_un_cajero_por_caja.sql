-- Un cajero por caja: los puestos de cajas ya cerradas sobran y, si en
-- una caja abierta había dos personas, se queda la que entró primero.
DELETE FROM `puesto_caja` WHERE `turno_id` IN (SELECT `id` FROM `turno_caja` WHERE `estado` = 'cerrado');--> statement-breakpoint
DELETE FROM `puesto_caja` WHERE `rowid` NOT IN (SELECT min(`rowid`) FROM `puesto_caja` GROUP BY `turno_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `puesto_un_cajero_por_turno` ON `puesto_caja` (`turno_id`);
