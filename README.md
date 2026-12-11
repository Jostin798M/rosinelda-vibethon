# Rosinelda · heladería, frutería y cafetería

Aplicación web para **Rosinelda**, heladería de Ibarra (Ecuador) abierta desde 1988. Se hizo para el **VibeThon 2026** de IEEE Computer Society UTN SBC.

Una sola aplicación con dos caras:

- **Sitio público** (sin inicio de sesión): el local, el menú con fotos reales, promociones y contacto.
- **Gestión** (con inicio de sesión): punto de venta, pagos simulados, facturación, inventario con recetas, panel de gestión y usuarios por rol.

> Estado: en desarrollo. Este README se actualiza en cada avance; el detalle está en [`docs/bitacora.md`](docs/bitacora.md).

| | |
|---|---|
| Producción | https://rosinelda-vibethon.vercel.app |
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

18 tablas en Turso. Se muestran las del negocio; `sesion`, `cuenta` y `verificacion` son de Better Auth y cuelgan de `usuario`.

```mermaid
erDiagram
    categoria ||--o{ producto : agrupa
    producto ||--o{ receta : "se prepara con"
    insumo ||--o{ receta : "se usa en"
    insumo ||--o{ movimiento_inventario : historial
    usuario ||--o{ venta : registra
    cliente ||--o{ venta : compra
    venta ||--|{ venta_detalle : contiene
    producto ||--o{ venta_detalle : "se vende en"
    venta ||--o{ pago : "intentos de pago"
    venta ||--o| factura : "se factura en"
    cliente ||--o{ factura : recibe
    venta ||--o{ movimiento_inventario : "descuenta stock"
    producto |o--o{ promocion : promociona

    producto {
        int id PK
        int categoria_id FK
        text nombre
        int precio_centavos
        text imagen_url "Vercel Blob"
        bool activo
    }
    insumo {
        int id PK
        text unidad "g, ml o unidad"
        int stock_actual "nunca negativo"
        int stock_minimo
    }
    receta {
        int producto_id PK,FK
        int insumo_id PK,FK
        int cantidad
    }
    venta {
        int id PK
        text pedido_ref UK "evita ventas duplicadas"
        int subtotal_centavos
        int descuento_centavos
        int iva_bp "15 % = 1500"
        int iva_centavos
        int total_centavos "CHECK: cuadra"
        text estado "completada o anulada"
    }
    pago {
        int id PK
        text pedido_ref
        int venta_id FK "nulo si se rechazó"
        text metodo "efectivo, tarjeta, transferencia"
        text estado "aprobado o rechazado"
        int vuelto_centavos
    }
    factura {
        int id PK
        int numero UK "secuencial"
        int venta_id FK,UK
        text estado "emitida o anulada"
        text motivo_anulacion
    }
    movimiento_inventario {
        int id PK
        int insumo_id FK
        text tipo "ingreso, venta, anulacion, ajuste"
        int cantidad "+ entra, - sale"
        int stock_resultante
    }
```

Tablas de apoyo: `secuencia` (contador de facturas), `ajuste_local` (IVA y datos del local, una sola fila), `publicacion_red` (publicaciones de redes que se muestran en el sitio).

**Por qué así:**

- **Dinero en centavos y stock en unidades mínimas**, siempre enteros, para que nunca se pierda un centavo ni un gramo por redondeo.
- **La receta** une producto e insumo: al vender, cada línea descuenta exactamente lo que consume.
- **Un pago rechazado no crea venta.** Se guarda con el `pedido_ref` del carrito; cuando un pago se aprueba, venta, detalle, pago, factura y movimientos se crean en una sola transacción.
- **Copias al vender:** el detalle guarda nombre y precio, y la factura los datos del cliente. Si después cambia el catálogo, las ventas pasadas no cambian.
- **La base se defiende sola:** restricciones `CHECK`, `UNIQUE` y claves foráneas impiden stock negativo, totales que no cuadran, facturas repetidas o dos pagos aprobados para la misma venta, aunque el código tuviera un error.

## Cómo probarlo

Requisitos: Node 24 y pnpm.

```bash
pnpm install
cp .env.example .env.local   # completar BETTER_AUTH_SECRET; la base local no necesita token
pnpm db:migrar               # crea las tablas en local.db
pnpm db:semilla              # carga el catálogo, insumos, recetas y usuarios de demostración
pnpm dev                     # http://localhost:3210
```

Pruebas:

```bash
pnpm test        # lógica de dinero e integración contra una base SQLite real
pnpm typecheck   # tipos
pnpm lint        # estilo y errores comunes
pnpm test:e2e    # recorridos reales en el navegador, en celular (Pixel 7) y computador
```

Las pruebas de navegador usan el servidor de `pnpm dev` y la base local con la semilla cargada. La primera vez hay que instalar el navegador con `pnpm exec playwright install chromium`.

## Credenciales de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@rosinelda.test` | `Admin-Rosinelda-2026` |
| Cajero | `caja@rosinelda.test` | `Caja-Rosinelda-2026` |

Son cuentas ficticias que crea `pnpm db:semilla`. Se ingresa en `/ingresar`; el enlace «Ingreso del personal» está al pie de la portada.

El cajero vende y consulta. Editar catálogo, precios e inventario, anular facturas y administrar usuarios es solo del administrador: si un cajero abre esas direcciones a mano, recibe un 403.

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
