CREATE TABLE `limite_intentos` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`count` integer NOT NULL,
	`last_request` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `limite_intentos_key_unique` ON `limite_intentos` (`key`);