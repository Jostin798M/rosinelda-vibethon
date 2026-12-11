# Rosinelda · heladería, frutería y cafetería

Aplicación web para **Rosinelda**, heladería de Ibarra (Ecuador) abierta desde 1988. Se hizo para el **VibeThon 2026** de IEEE Computer Society UTN SBC.

Una sola aplicación con dos caras:

- **Sitio público** (sin inicio de sesión): el local, el menú con fotos reales, promociones y contacto.
- **Gestión** (con inicio de sesión): punto de venta, pagos simulados, facturación, inventario con recetas, panel de gestión y usuarios por rol.

> Estado: en desarrollo. Este README se actualiza en cada avance; el detalle está en [`docs/bitacora.md`](docs/bitacora.md).

| | |
|---|---|
| Producción | _pendiente_ |
| Video del pitch | _pendiente_ |

---

## Stack

| Capa | Herramienta | Para qué |
|---|---|---|
| Framework | Next.js 16 (App Router) + TypeScript | Sitio, gestión y rutas de API en un solo proyecto |
| Base de datos | Turso (libSQL) | Base de datos en la nube, obligatoria en el reto |
| Acceso a datos | Drizzle ORM + drizzle-kit | Esquema en TypeScript, migraciones versionadas y transacciones |
| Autenticación | Better Auth | Sesiones guardadas en Turso y roles administrador / cajero |
| Validación | Zod | Revisa cada dato que llega del navegador antes de tocar la base |
| Estilos | Tailwind CSS 4 + shadcn/ui | Diseño responsivo y componentes accesibles |
| Animación | Motion | Microinteracciones y transiciones |
| Imágenes | Vercel Blob | Fotos del catálogo y del sitio |
| Pruebas | Vitest + Playwright | Lógica de negocio, base de datos real y flujos completos en celular y computador |
| Calidad | Biome | Lint y formato |
| Paquetes | pnpm | |
| Hosting | Vercel | |

El porqué de cada elección está en [`docs/decisiones.md`](docs/decisiones.md).

## Mapa de la base de datos

_Se completa al crear el esquema._

## Cómo probarlo

_Se completa con la primera versión funcional._

## Credenciales de demostración

_Se completan con el script de datos de demostración._

## Uso de inteligencia artificial

Ver [`docs/uso-de-ia.md`](docs/uso-de-ia.md).

## Documentación

| Archivo | Contenido |
|---|---|
| [`docs/plan.md`](docs/plan.md) | Módulos, rutas, estructura de carpetas, estrategia de pruebas y fases |
| [`docs/decisiones.md`](docs/decisiones.md) | Decisiones técnicas y su porqué |
| [`docs/bitacora.md`](docs/bitacora.md) | Registro de cada sesión de trabajo |
| [`docs/convenciones.md`](docs/convenciones.md) | Commits, ramas y estilo de código |
| [`docs/uso-de-ia.md`](docs/uso-de-ia.md) | Cómo se usó la IA durante el desarrollo |
