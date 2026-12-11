# Plan del proyecto

## 1. Dos caras, un proyecto

La aplicación se divide en dos partes que **no comparten diseño ni código de pantalla**. Solo comparten la base de datos y los servicios.

| | Sitio público | Gestión |
|---|---|---|
| Quién entra | Cualquiera, sin cuenta | Administrador y cajero |
| Qué hace | Mostrar el local, el menú y las promociones | Vender, cobrar, facturar, controlar stock |
| Cómo se ve | Fotos grandes, video, animaciones | Rápido y claro, botones grandes, pensado para la caja |
| Carpeta | `src/app/(sitio)/` | `src/app/(gestion)/` |

Las dos partes comparten un único layout raíz con lo mínimo (fuentes, colores, idioma) y cada grupo tiene su propio layout encima. Next.js divide el código por ruta, así que el código del panel no se descarga en el sitio público y al revés. Se descartó tener dos layouts raíz porque obliga a recargar la página completa al pasar de una parte a otra y duplica la configuración de fuentes y metadatos. Lo que el administrador cambia en el panel (un precio, una promoción, un producto desactivado) aparece en el sitio porque ambos leen la misma base.

## 2. Mapa de rutas

### Sitio público

| Ruta | Contenido |
|---|---|
| `/` | Portada con video, destacados, «helado del día», historia corta, promociones activas, publicaciones de redes, mapa y contacto |
| `/menu` | Catálogo completo por categoría |
| `/menu/[slug]` | Ficha de producto: foto, video, precio, ingredientes |
| `/promociones` | Promociones vigentes |
| `/contacto` | Dirección, mapa de Google, «Cómo llegar», horario, WhatsApp |
| `/privacidad` | Política de privacidad (provisional, editable) |
| `/terminos` | Términos y condiciones (provisional, editable) |
| cualquier otra | Página 404 con la identidad de la marca |

### Gestión

| Ruta | Módulo | Admin | Cajero |
|---|---|:-:|:-:|
| `/ingresar` | Inicio de sesión | ✓ | ✓ |
| `/panel` | 6 · Panel de gestión | ✓ | solo lectura |
| `/panel/vender` | 2 · Punto de venta + 3 · Pago | ✓ | ✓ |
| `/panel/ventas` | Historial de ventas | ✓ | ✓ |
| `/panel/facturas` y `/panel/facturas/[id]` | 4 · Facturación (consultar, imprimir) | ✓ | ✓ |
| Anular factura | 4 · Facturación | ✓ | ✗ |
| `/panel/catalogo` | 1 · Catálogo y recetas | ✓ | ✗ |
| `/panel/inventario` | 5 · Insumos, ingresos, movimientos | ✓ | ✗ |
| `/panel/promociones` | 8 · Contenido del sitio | ✓ | ✗ |
| `/panel/redes` | 8 · Publicaciones de redes en el sitio | ✓ | ✗ |
| `/panel/usuarios` | 7 · Usuarios y roles | ✓ | ✗ |
| `/panel/ajustes` | IVA, datos del local | ✓ | ✗ |

Los permisos se revisan **en el servidor**, en cada servicio, no solo ocultando botones.

### API (`src/app/api/`)

Rutas de API del mismo proyecto, como piden las bases. Cada una valida la entrada con Zod, verifica la sesión y el rol, y llama a un servicio.

## 3. Estructura de carpetas

Basada en la guía oficial de Next.js 16 (`node_modules/next/dist/docs/app/getting-started/project-structure.md`): grupos de rutas para separar secciones sin cambiar las URLs, y el código de cada funcionalidad agrupado en su propia carpeta.

```
src/
├── app/
│   ├── (sitio)/            ← sitio público, layout de grupo
│   ├── (gestion)/          ← login y panel, layout de grupo
│   ├── api/                ← rutas de API
│   └── not-found.tsx       ← 404
├── modulos/                ← lógica de negocio por módulo
│   ├── catalogo/
│   ├── ventas/             ← incluye la transacción de venta completa
│   ├── pagos/
│   ├── facturacion/
│   ├── inventario/
│   ├── reportes/
│   └── usuarios/
│       (cada uno: servicio.ts, validacion.ts, componentes/, *.test.ts)
├── db/
│   ├── esquema/            ← tablas en TypeScript (Drizzle)
│   ├── cliente.ts
│   └── semilla/            ← datos de demostración
├── lib/
│   ├── dinero.ts           ← centavos, IVA, redondeo
│   ├── sesion.ts           ← verificación de sesión y rol
│   └── …
├── components/
│   ├── ui/                 ← componentes base (shadcn/ui)
│   └── marca/              ← logo, decoraciones, animaciones propias
└── proxy.ts                ← redirige al login si no hay sesión (primera barrera)
drizzle/                    ← migraciones SQL generadas
pruebas/e2e/                ← pruebas de punta a punta (Playwright)
scripts/                    ← carga de datos y subida de imágenes a Blob
```

## 4. Reglas que no se negocian

1. **Dinero en centavos enteros.** Nunca decimales. El IVA se guarda en puntos básicos (15 % = 1500).
2. **Venta atómica.** Venta, detalle, pago, factura y descuento de stock van dentro de una sola transacción. Si algo falla, no queda nada guardado.
3. **Sin stock no se vende.** Se verifica dentro de la misma transacción, no antes.
4. **Factura con número único.** Lo garantiza la base (restricción `UNIQUE` y contador dentro de la transacción).
5. **Anular devuelve el stock** y deja un movimiento de inventario con el motivo.
6. **Nada escrito en el código.** Todo dato sale de Turso; el catálogo de demostración se carga con un script.
7. **Permisos en el servidor.** El cajero no puede editar catálogo, precios ni inventario aunque llame a la API directamente.

## 5. Estrategia de pruebas

Pruebas que demuestran que la app funciona, no solo que la página carga.

| Nivel | Herramienta | Qué se prueba |
|---|---|---|
| Unidad | Vitest | Totales, IVA y descuentos al centavo; vuelto; regla de tarjeta; casos borde (0, redondeos, descuentos mayores al subtotal) |
| Integración | Vitest + libSQL local real | La transacción de venta completa; fallo a la mitad sin dejar rastro; stock insuficiente; números de factura sin repetir con ventas simultáneas; anulación que devuelve stock; cajero bloqueado en rutas de admin |
| Punta a punta | Playwright | Venta completa en celular y en computador; login por rol; cambio de precio que aparece en el POS y en el sitio |
| Accesibilidad | Playwright + axe | Contraste, etiquetas, navegación con teclado |
| Responsivo | Playwright | Capturas en 360, 390, 768, 1024 y 1440 px de cada pantalla |
| Producción | Manual sobre la URL de Vercel | El mismo recorrido del pitch |

## 6. Fases

| # | Fase | Resultado |
|---|---|---|
| 0 | Planificación | Este documento, repo, recursos ordenados |
| 1 | Base técnica | Turso + Drizzle, esquema, migraciones, semilla, Vercel conectado |
| 2 | Autenticación y roles | Login, sesiones, proxy y permisos |
| 3 | Catálogo e inventario | CRUD de productos, insumos, recetas, imágenes en Blob |
| 4 | Venta completa | POS, pagos, factura, descuento de stock, anulación |
| 5 | Panel de gestión | Cifras del día, gráficos, alertas |
| 6 | Sitio público | Portada, menú, promociones, contacto, legales, 404 |
| 7 | Identidad e interacción | Logo PNG oficial, paleta del manual y la interacción del Vibe Pack |
| 8 | Pulido | Animaciones, estados de carga y error, accesibilidad |
| 9 | Entrega | README final, mapa de la base, pruebas en producción, pitch |
