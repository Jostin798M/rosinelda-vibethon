CREATE TABLE `cuenta` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cuenta_usuario_idx` ON `cuenta` (`user_id`);--> statement-breakpoint
CREATE TABLE `sesion` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	`impersonated_by` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sesion_token_unique` ON `sesion` (`token`);--> statement-breakpoint
CREATE INDEX `sesion_usuario_idx` ON `sesion` (`user_id`);--> statement-breakpoint
CREATE TABLE `usuario` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`role` text DEFAULT 'cajero' NOT NULL,
	`banned` integer DEFAULT false,
	`ban_reason` text,
	`ban_expires` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "usuario_rol_valido" CHECK("usuario"."role" in ('admin', 'cajero'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuario_email_unique` ON `usuario` (`email`);--> statement-breakpoint
CREATE TABLE `verificacion` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verificacion_identificador_idx` ON `verificacion` (`identifier`);--> statement-breakpoint
CREATE TABLE `categoria` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`slug` text NOT NULL,
	`descripcion` text,
	`orden` integer DEFAULT 0 NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categoria_nombre_unique` ON `categoria` (`nombre`);--> statement-breakpoint
CREATE UNIQUE INDEX `categoria_slug_unique` ON `categoria` (`slug`);--> statement-breakpoint
CREATE TABLE `producto` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`categoria_id` integer NOT NULL,
	`nombre` text NOT NULL,
	`slug` text NOT NULL,
	`descripcion` text,
	`precio_centavos` integer NOT NULL,
	`imagen_url` text,
	`video_url` text,
	`activo` integer DEFAULT true NOT NULL,
	`destacado` integer DEFAULT false NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`categoria_id`) REFERENCES `categoria`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "producto_precio_no_negativo" CHECK("producto"."precio_centavos" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `producto_slug_unique` ON `producto` (`slug`);--> statement-breakpoint
CREATE INDEX `producto_categoria_idx` ON `producto` (`categoria_id`);--> statement-breakpoint
CREATE TABLE `receta` (
	`producto_id` integer NOT NULL,
	`insumo_id` integer NOT NULL,
	`cantidad` integer NOT NULL,
	PRIMARY KEY(`producto_id`, `insumo_id`),
	FOREIGN KEY (`producto_id`) REFERENCES `producto`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`insumo_id`) REFERENCES `insumo`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "receta_cantidad_positiva" CHECK("receta"."cantidad" > 0)
);
--> statement-breakpoint
CREATE INDEX `receta_insumo_idx` ON `receta` (`insumo_id`);--> statement-breakpoint
CREATE TABLE `insumo` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`unidad` text NOT NULL,
	`stock_actual` integer DEFAULT 0 NOT NULL,
	`stock_minimo` integer DEFAULT 0 NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "insumo_stock_no_negativo" CHECK("insumo"."stock_actual" >= 0),
	CONSTRAINT "insumo_minimo_no_negativo" CHECK("insumo"."stock_minimo" >= 0),
	CONSTRAINT "insumo_unidad_valida" CHECK("insumo"."unidad" in ('g', 'ml', 'unidad'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `insumo_nombre_unique` ON `insumo` (`nombre`);--> statement-breakpoint
CREATE TABLE `movimiento_inventario` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`insumo_id` integer NOT NULL,
	`tipo` text NOT NULL,
	`cantidad` integer NOT NULL,
	`stock_resultante` integer NOT NULL,
	`venta_id` integer,
	`nota` text,
	`usuario_id` text,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`insumo_id`) REFERENCES `insumo`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "movimiento_tipo_valido" CHECK("movimiento_inventario"."tipo" in ('ingreso', 'venta', 'anulacion', 'ajuste')),
	CONSTRAINT "movimiento_cantidad_no_cero" CHECK("movimiento_inventario"."cantidad" <> 0),
	CONSTRAINT "movimiento_stock_no_negativo" CHECK("movimiento_inventario"."stock_resultante" >= 0)
);
--> statement-breakpoint
CREATE INDEX `movimiento_insumo_fecha_idx` ON `movimiento_inventario` (`insumo_id`,`creado_en`);--> statement-breakpoint
CREATE INDEX `movimiento_venta_idx` ON `movimiento_inventario` (`venta_id`);--> statement-breakpoint
CREATE TABLE `ajuste_local` (
	`id` integer PRIMARY KEY DEFAULT 1 NOT NULL,
	`nombre` text NOT NULL,
	`eslogan` text,
	`direccion` text NOT NULL,
	`referencia` text,
	`ciudad` text NOT NULL,
	`telefono` text,
	`whatsapp` text,
	`correo` text,
	`horario` text,
	`mapa_consulta` text,
	`latitud` real,
	`longitud` real,
	`facebook_url` text,
	`instagram_url` text,
	`tiktok_url` text,
	`iva_bp` integer DEFAULT 1500 NOT NULL,
	`razon_social` text NOT NULL,
	`ruc` text NOT NULL,
	`establecimiento` text DEFAULT '001' NOT NULL,
	`punto_emision` text DEFAULT '001' NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "ajuste_una_fila" CHECK("ajuste_local"."id" = 1),
	CONSTRAINT "ajuste_iva_valido" CHECK("ajuste_local"."iva_bp" between 0 and 10000)
);
--> statement-breakpoint
CREATE TABLE `promocion` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text,
	`etiqueta` text,
	`producto_id` integer,
	`precio_promo_centavos` integer,
	`imagen_url` text,
	`inicia_en` integer NOT NULL,
	`termina_en` integer,
	`activa` integer DEFAULT true NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`actualizado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`producto_id`) REFERENCES `producto`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "promocion_fechas_validas" CHECK("promocion"."termina_en" is null or "promocion"."termina_en" > "promocion"."inicia_en")
);
--> statement-breakpoint
CREATE INDEX `promocion_vigencia_idx` ON `promocion` (`activa`,`inicia_en`);--> statement-breakpoint
CREATE TABLE `publicacion_red` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`red` text NOT NULL,
	`url` text NOT NULL,
	`imagen_url` text NOT NULL,
	`texto` text,
	`publicada_en` integer NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "publicacion_red_valida" CHECK("publicacion_red"."red" in ('instagram', 'facebook', 'tiktok'))
);
--> statement-breakpoint
CREATE INDEX `publicacion_activa_idx` ON `publicacion_red` (`activa`,`publicada_en`);--> statement-breakpoint
CREATE TABLE `cliente` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tipo_identificacion` text NOT NULL,
	`identificacion` text NOT NULL,
	`nombre` text NOT NULL,
	`correo` text,
	`telefono` text,
	`direccion` text,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "cliente_tipo_valido" CHECK("cliente"."tipo_identificacion" in ('consumidor_final', 'cedula', 'ruc', 'pasaporte'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cliente_identificacion_unique` ON `cliente` (`identificacion`);--> statement-breakpoint
CREATE TABLE `factura` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`numero` integer NOT NULL,
	`venta_id` integer NOT NULL,
	`cliente_id` integer NOT NULL,
	`cliente_identificacion` text NOT NULL,
	`cliente_nombre` text NOT NULL,
	`subtotal_centavos` integer NOT NULL,
	`descuento_centavos` integer NOT NULL,
	`iva_bp` integer NOT NULL,
	`iva_centavos` integer NOT NULL,
	`total_centavos` integer NOT NULL,
	`forma_pago` text NOT NULL,
	`estado` text DEFAULT 'emitida' NOT NULL,
	`motivo_anulacion` text,
	`anulada_por` text,
	`anulada_en` integer,
	`emitida_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`cliente_id`) REFERENCES `cliente`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`anulada_por`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "factura_estado_valido" CHECK("factura"."estado" in ('emitida', 'anulada')),
	CONSTRAINT "factura_forma_pago_valida" CHECK("factura"."forma_pago" in ('efectivo', 'tarjeta', 'transferencia')),
	CONSTRAINT "factura_anulada_tiene_motivo" CHECK("factura"."estado" <> 'anulada' or ("factura"."motivo_anulacion" is not null and "factura"."anulada_en" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `factura_numero_unique` ON `factura` (`numero`);--> statement-breakpoint
CREATE UNIQUE INDEX `factura_ventaId_unique` ON `factura` (`venta_id`);--> statement-breakpoint
CREATE INDEX `factura_fecha_idx` ON `factura` (`emitida_en`);--> statement-breakpoint
CREATE TABLE `pago` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pedido_ref` text NOT NULL,
	`venta_id` integer,
	`metodo` text NOT NULL,
	`estado` text NOT NULL,
	`monto_centavos` integer NOT NULL,
	`recibido_centavos` integer,
	`vuelto_centavos` integer,
	`tarjeta_ultimos4` text,
	`tarjeta_marca` text,
	`referencia` text,
	`motivo_rechazo` text,
	`usuario_id` text NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "pago_aprobado_tiene_venta" CHECK("pago"."estado" <> 'aprobado' or "pago"."venta_id" is not null),
	CONSTRAINT "pago_metodo_valido" CHECK("pago"."metodo" in ('efectivo', 'tarjeta', 'transferencia')),
	CONSTRAINT "pago_estado_valido" CHECK("pago"."estado" in ('aprobado', 'rechazado')),
	CONSTRAINT "pago_monto_positivo" CHECK("pago"."monto_centavos" > 0)
);
--> statement-breakpoint
CREATE INDEX `pago_pedido_idx` ON `pago` (`pedido_ref`);--> statement-breakpoint
CREATE INDEX `pago_venta_idx` ON `pago` (`venta_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `pago_un_aprobado_por_venta` ON `pago` (`venta_id`) WHERE "pago"."estado" = 'aprobado';--> statement-breakpoint
CREATE TABLE `secuencia` (
	`nombre` text PRIMARY KEY NOT NULL,
	`valor` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `venta` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pedido_ref` text NOT NULL,
	`usuario_id` text NOT NULL,
	`cliente_id` integer NOT NULL,
	`estado` text DEFAULT 'completada' NOT NULL,
	`subtotal_centavos` integer NOT NULL,
	`descuento_porcentaje_bp` integer,
	`descuento_centavos` integer DEFAULT 0 NOT NULL,
	`iva_bp` integer NOT NULL,
	`iva_centavos` integer NOT NULL,
	`total_centavos` integer NOT NULL,
	`creado_en` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`cliente_id`) REFERENCES `cliente`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "venta_estado_valido" CHECK("venta"."estado" in ('completada', 'anulada')),
	CONSTRAINT "venta_descuento_valido" CHECK("venta"."descuento_centavos" >= 0 and "venta"."descuento_centavos" <= "venta"."subtotal_centavos"),
	CONSTRAINT "venta_total_cuadra" CHECK("venta"."total_centavos" = "venta"."subtotal_centavos" - "venta"."descuento_centavos" + "venta"."iva_centavos")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `venta_pedidoRef_unique` ON `venta` (`pedido_ref`);--> statement-breakpoint
CREATE INDEX `venta_fecha_idx` ON `venta` (`creado_en`);--> statement-breakpoint
CREATE INDEX `venta_usuario_idx` ON `venta` (`usuario_id`);--> statement-breakpoint
CREATE TABLE `venta_detalle` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`venta_id` integer NOT NULL,
	`producto_id` integer NOT NULL,
	`nombre_producto` text NOT NULL,
	`precio_unitario_centavos` integer NOT NULL,
	`cantidad` integer NOT NULL,
	`total_centavos` integer NOT NULL,
	FOREIGN KEY (`venta_id`) REFERENCES `venta`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`producto_id`) REFERENCES `producto`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "detalle_cantidad_positiva" CHECK("venta_detalle"."cantidad" > 0),
	CONSTRAINT "detalle_total_cuadra" CHECK("venta_detalle"."total_centavos" = "venta_detalle"."precio_unitario_centavos" * "venta_detalle"."cantidad")
);
--> statement-breakpoint
CREATE INDEX `detalle_venta_idx` ON `venta_detalle` (`venta_id`);--> statement-breakpoint
CREATE INDEX `detalle_producto_idx` ON `venta_detalle` (`producto_id`);