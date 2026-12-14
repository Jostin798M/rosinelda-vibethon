# Rosinelda · heladería, frutería y cafetería

[![CI](https://github.com/Jostin798M/rosinelda-vibethon/actions/workflows/ci.yml/badge.svg)](https://github.com/Jostin798M/rosinelda-vibethon/actions/workflows/ci.yml)

Aplicación web para **Rosinelda**, heladería de Ibarra (Ecuador) abierta desde 1988. Se hizo para el **VibeThon 2026** de IEEE Computer Society UTN SBC.

Una sola aplicación con dos caras:

- **Sitio público** (sin inicio de sesión): el local, el menú con fotos reales, promociones y contacto.
- **Gestión** (con inicio de sesión): punto de venta, pagos simulados, facturación, inventario con recetas, panel de gestión y usuarios por rol.

> Estado: en desarrollo. Este README se actualiza en cada avance; el detalle está en [`docs/bitacora.md`](docs/bitacora.md).

| | |
|---|---|
| Producción | https://rosinelda-vibethon.vercel.app |
| Ingreso del personal | https://rosinelda-vibethon.vercel.app/ingresar |
| Administración | `admin@rosinelda.test` · `Admin-Rosinelda-2026` |
| Caja 1 (Mayra Andrade) | `caja@rosinelda.test` · `Caja-Rosinelda-2026` |
| Caja 2 (Luis Cevallos) | `caja2@rosinelda.test` · `Caja2-Rosinelda-2026` |
| Video del pitch | https://youtu.be/ZHU_ixctdlU |
| Documentos (Drive) | [Base de datos, arquitectura, requisitos, manuales y capacitaciones](https://drive.google.com/drive/folders/1fuD09IzMxur56Aw6zdf3peHjwbCuTnCA?usp=sharing) |

Son cuentas ficticias de demostración. Los pagos son simulados: no se cobra nada de verdad.

## Cómo se ve

<p align="center"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/escena-portada.webp?v=3" alt="El sitio en una laptop, una tablet y un teléfono" width="100%"></p>

**Sitio público**, en modo claro y oscuro, y en el teléfono:

<table>
<tr>
<td width="50%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-sitio-portada-claro.webp?v=3" alt="Portada del sitio en modo claro" width="100%"></td>
<td width="50%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-sitio-portada-oscuro.webp?v=3" alt="Portada del sitio en modo oscuro" width="100%"></td>
</tr>
</table>

<table>
<tr>
<td width="55%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-sitio-redes-claro.webp?v=2" alt="Sección En nuestras redes con videos y publicaciones" width="100%"></td>
<td width="15%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/telefono-movil-portada-claro.webp?v=3" alt="Portada en el teléfono" width="100%"></td>
<td width="15%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/telefono-movil-menu-claro.webp?v=2" alt="Menú del sitio en el teléfono" width="100%"></td>
<td width="15%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/telefono-movil-carta-oscuro.webp?v=2" alt="Carta en el teléfono, modo oscuro" width="100%"></td>
</tr>
</table>

**Gestión**: inicio de administración, caja y preparación en la tablet del mostrador, y bodega:

<table>
<tr>
<td width="50%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-inicio-claro.webp?v=2" alt="Inicio de administración en modo claro" width="100%"></td>
<td width="50%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-inicio-oscuro.webp?v=2" alt="Inicio de administración en modo oscuro" width="100%"></td>
</tr>
<tr>
<td><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/tablet-caja.webp?v=2" alt="Caja con un pedido en curso, en una tablet" width="100%"></td>
<td><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/tablet-preparacion.webp?v=2" alt="Pantalla de preparación en una tablet" width="100%"></td>
</tr>
<tr>
<td colspan="2" align="center"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-bodega.webp?v=2" alt="Bodega con los productos y sus porciones" width="70%"></td>
</tr>
</table>

**Lo último**: el pedido pagado desde el sitio (por transferencia, con la foto del comprobante que la caja revisa y aprueba), el helado del día en la portada, la tarjeta de sellos al cobrar (cada 10 compras, un helado gratis), el armador de helados, los sabores más pedidos y la factura del canje:

<table>
<tr>
<td width="25%" align="center"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/telefono-movil-pedido-web-transferencia.webp?v=1" alt="Mi pedido en el teléfono: pago por transferencia con las cuentas del local y la foto del comprobante" width="90%"></td>
<td width="75%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-pedidos-web-bandeja.webp?v=1" alt="Bandeja de pedidos de la web en la caja, con la vista previa del comprobante y el botón Aprobar pago" width="100%"></td>
</tr>
</table>

<table>
<tr>
<td width="50%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-sitio-helado-del-dia.webp?v=2" alt="Portada con el helado del día: el sabor más pedido de la semana" width="100%"></td>
<td width="50%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-cobro-puntos.webp?v=2" alt="Cobro con la tarjeta de sellos llena y el helado gratis marcado" width="100%"></td>
</tr>
<tr>
<td><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-armador.webp?v=2" alt="Armador de helados: cono, dos bolas y salsa de mora" width="100%"></td>
<td><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-informe-sabores.webp?v=2" alt="Informe con los sabores más pedidos en kilos y pedidos" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/laptop-panel-factura.webp?v=2" alt="Factura del canje con el descuento del helado gratis" width="100%"></td>
<td width="50%" align="center"><img src="https://tgfc9xlvchj9lmrw.public.blob.vercel-storage.com/capturas/readme/marcos/telefono-movil-ficha.webp?v=2" alt="Ficha de un producto en el teléfono" width="45%"></td>
</tr>
</table>

## Evalúa en 3 minutos

1. **Sitio público.** Abre la portada y la [carta](https://rosinelda-vibethon.vercel.app/carta). Prueba el modo oscuro (botón del sol o la luna), abre un producto y agrégalo a «Mi pedido».
2. **Una venta completa.** Ingresa como Caja 1 y entra a **Caja**. Si la caja está cerrada, ábrela contando el fondo. Agrega una **Copa Rosinelda** ($5,25) y cobra con **Tarjeta**. El datáfono es simulado: elige **«Aprobada»** y se cobran **$6,04** ($5,25 + IVA 15 % $0,79).
3. **Lo que deja la venta.** Sale la factura con su número, su QR de consulta para el cliente y el **número de orden**. En **Preparación** está la orden con su tiempo estimado; dos toques la marcan lista.
4. **Un pago rechazado.** Repite y elige **«Fondos insuficientes»**: el intento queda registrado y el pedido sigue abierto para cobrarlo de otra forma.
5. **Administración.** Ingresa como administración. En **Bodega → Historial** está el descuento de stock de esa venta. En **Facturas**, anúlala con un motivo y el stock vuelve. En **Informe**, descarga el PDF del día.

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
| Informes | @react-pdf/renderer | El informe en PDF, armado en el servidor |
| Avisos | web-push | Notificaciones al teléfono (Web Push con VAPID) |
| Mapa | Leaflet | Elegir la ubicación del local en Ajustes |
| Pruebas | Vitest + Playwright | Lógica de negocio, base de datos real y flujos completos en celular y computador |
| Calidad | Biome | Lint y formato |
| Paquetes | pnpm | |
| Hosting | Vercel | |

El porqué de cada elección está en [`docs/decisiones.md`](docs/decisiones.md).

## Arquitectura

![Arquitectura de Rosinelda: sitio público, gestión, preparación y caja en Vercel, sobre una capa común con sesión, validación y Drizzle, que guarda todo en Turso](docs/arquitectura.svg)

Una sola aplicación Next.js en Vercel. Las cuatro caras (sitio, gestión, preparación y caja) comparten la sesión, la validación y el acceso a datos, y leen las mismas tablas de Turso: nada del menú ni de los precios está escrito en el código. La venta completa es una sola transacción: si algo falla, no se guarda nada.

## Mapa de la base de datos

38 tablas en Turso, en dos diagramas: primero el núcleo de la venta (lo que piden las bases) y después la operación del local (cajas, mesas, lotes, avisos). `sesion`, `cuenta`, `verificacion` y `limite_intentos` son de Better Auth y cuelgan de `usuario`.

### 1. Venta, factura e inventario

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

### 2. Cajas, mesas, pedidos de la web, bodega y avisos

```mermaid
erDiagram
    caja ||--o{ turno_caja : "se abre en"
    turno_caja ||--o{ venta : "cobra"
    turno_caja ||--o{ movimiento_caja : "entradas y salidas"
    turno_caja ||--o{ puesto_caja : "quién atiende"
    usuario ||--o{ puesto_caja : ocupa
    turno_caja ||--o{ descuento_caja : "faltante a cobrar"
    turno_caja ||--o{ traslado_turno : "cambio de caja"
    turno_caja ||--o{ cambio_puesto : "relevos"
    mesa |o--o{ mesa : "unida a"
    mesa ||--o{ pedido_mesa : "cuentas"
    pedido_mesa ||--o{ pedido_mesa_item : "rondas"
    pedido_mesa |o--o{ orden_preparacion : "cada ronda"
    venta |o--o| orden_preparacion : "venta rápida"
    producto ||--o{ pedido_mesa_item : "se pide en"
    pedido_mesa |o--o| venta : "se cobra en"
    pedido_web |o--o| venta : "se cobra en"
    insumo ||--o{ lote_insumo : "lotes"
    turno_caja ||--o{ aviso : "descuadre"
    producto ||--o{ aviso : "pedido de reposición"
    usuario ||--o{ suscripcion_push : "avisos al teléfono"
    usuario ||--o{ cambio_bodega : "deshacer y rehacer"

    turno_caja {
        int id PK
        int caja_id FK
        text estado "abierto o cerrado"
        int fondo_centavos "para dar vuelto"
        int esperado_centavos "lo que debería haber"
        int contado_centavos "lo que se contó"
        text revision "cuadre revisado por admin"
    }
    pedido_mesa {
        int id PK
        int mesa_id FK
        text estado "abierto, cobrado o cancelado"
        int venta_id FK "al cobrar"
    }
    pedido_web {
        int id PK
        text clave UK "enlace de seguimiento, al azar"
        text estado "recibido, cobrado o rechazado"
        text entrega "retiro o domicilio"
        text metodo_pago "tarjeta o transferencia"
        text comprobante_url "foto de la transferencia"
        int a_pagar_centavos "total con IVA"
        text lineas "copia con el precio de la carta"
        int venta_id FK "al cobrar, en la misma transacción"
        text motivo_rechazo "lo ve el cliente"
    }
    lote_insumo {
        int id PK
        int insumo_id FK
        int cantidad_restante
        int costo_centavos
        int expira_en "vence primero, sale primero"
    }
    aviso {
        int id PK
        text tipo "descuadre o reposición"
        int veces "no se repite: suma"
        int visto_en
    }
    cambio_bodega {
        int id PK
        text area "bodega o usuarios"
        text copia "estado anterior, para deshacer"
        bool deshecho
    }
    orden_preparacion {
        int id PK
        text dia "el número vuelve a 1 cada día"
        int numero
        text platos "copia de lo que hay que preparar"
        int estimado_seg "con la cola de ese momento"
        int listo_en "dos toques en la pantalla"
    }
```

Tablas de apoyo: `secuencia` (contador de facturas), `ajuste_local` (IVA y datos del local, una sola fila), `cuenta_bancaria` (cuentas para pagos por transferencia), `publicacion_red` (publicaciones de redes que se muestran en el sitio), `texto_sitio` (textos del sitio editables desde el panel), `recurso_sitio` (biblioteca de imágenes subidas a Vercel Blob).

**Por qué así:**

- **Dinero en centavos y stock en unidades mínimas**, siempre enteros, para que nunca se pierda un centavo ni un gramo por redondeo.
- **La receta** une producto e insumo: al vender, cada línea descuenta exactamente lo que consume.
- **Un pago rechazado no crea venta.** Se guarda con el `pedido_ref` del carrito; cuando un pago se aprueba, venta, detalle, pago, factura y movimientos se crean en una sola transacción.
- **Copias al vender:** el detalle guarda nombre y precio, y la factura los datos del cliente. Si después cambia el catálogo, las ventas pasadas no cambian.
- **Turnos de caja:** cada venta queda ligada al turno de una caja. Al cerrar se compara lo esperado con lo contado; un descuadre genera un aviso y la administración lo revisa.
- **Lotes de insumo:** el stock se descuenta del lote que vence primero, así la bodega sabe qué está por caducar y cuánto costó.
- **Deshacer y rehacer:** antes de eliminar en bodega o usuarios se guarda una copia exacta (con receta, lotes y promociones); los últimos 3 cambios de cada persona se pueden deshacer.
- **La base se defiende sola:** restricciones `CHECK`, `UNIQUE` y claves foráneas impiden stock negativo, totales que no cuadran, facturas repetidas o dos pagos aprobados para la misma venta, aunque el código tuviera un error.

## Más allá de lo obligatorio

- **Inicio** con un tablero de un vistazo (vendido hoy contra la semana pasada, cajas abiertas, alertas) e **Informe** por periodo con **PDF descargable** y análisis de dónde se pierde plata.
- **Armar helado** en la caja, paso a paso, con fotos recortadas de cada base, sabor y topping, y el precio actualizado en vivo.
- **Mesas**: cuentas abiertas por mesa, rondas, unir y cambiar de mesa.
- **Preparación** (pantalla de órdenes, sin comanda de papel): cada venta y cada ronda llega con número y tiempo estimado; cambia sola de «A tiempo» a «Casi listo» y «Atrasado», y se marca lista con dos toques.
- **Factura con QR**: el cliente la escanea y la consulta en su celular, con un enlace firmado que no deja abrir facturas ajenas.
- **Historial de bodega**: todo lo que entró y salió, por día, con filtros.
- **Avisos** en el panel y **al teléfono** (Web Push) cuando la caja pide reposición o cierra con descuadre.
- **Sitio editable** desde el panel: textos, imágenes, promociones, mapa del local y publicaciones de redes.
- **Pedidos desde la carta**, de dos formas:
  - **Desde el sitio**, pagado al enviarlo (sin efectivo). El cliente puede quitar ingredientes, como en la caja, y ve el total exacto con IVA.
    - **Tarjeta** (datáfono simulado, sin datos de tarjeta): si se aprueba, la venta y la factura se registran al instante y el pedido pasa directo a preparación para la hora elegida. Si se rechaza, no queda nada guardado.
    - **Transferencia**: el cliente sube la foto del comprobante (solo imágenes). El pedido espera en la bandeja «Pedidos de la web» de la caja, que muestra la vista previa y el monto a transferir; al aprobarlo se registra la venta en el turno y pasa a preparación, y si no se puede atender se rechaza con un motivo. Al aprobarlo o rechazarlo, la caja le avisa al cliente por WhatsApp (`wa.me`) con el enlace de seguimiento.
    - El cliente sigue el estado (revisando la transferencia, en preparación, listo, entregado) en `/pedido/<clave>`, sin cuenta. Los precios siempre salen de la base y hay un freno a envíos repetidos.
  - **Por WhatsApp**: el pedido va como mensaje con un enlace y un QR para la caja; no se guarda nada hasta que la caja lo cobra.
- **SEO**: metadatos por página, `sitemap.xml`, `robots.txt`, imágenes para compartir en redes y datos estructurados del local (`IceCreamShop` con dirección, horario y mapa). El sitio ya está verificado en **Google Search Console** y el sitemap fue enviado; Google todavía lo tiene **en revisión**, así que aún no aparece en los resultados de búsqueda.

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

Están también al inicio, junto al enlace de producción.

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@rosinelda.test` | `Admin-Rosinelda-2026` |
| Cajero (Mayra Andrade) | `caja@rosinelda.test` | `Caja-Rosinelda-2026` |
| Cajero (Luis Cevallos) | `caja2@rosinelda.test` | `Caja2-Rosinelda-2026` |

Son cuentas ficticias que crea `pnpm db:semilla`. Con los dos cajeros se prueban dos cajas abiertas a la vez, los relevos y los traslados de turno. Se ingresa en `/ingresar`; el enlace «Ingreso del personal» está al pie de la portada.

El cajero vende y consulta. Editar catálogo, precios e inventario, anular facturas y administrar usuarios es solo del administrador: si un cajero abre esas direcciones a mano, recibe un 403.

## Uso de inteligencia artificial

Ver [`docs/uso-de-ia.md`](docs/uso-de-ia.md).

## Documentación

Los documentos para el jurado (diccionario de datos, esquema SQL, arquitectura, especificación de requisitos, manual de uso y capacitaciones para clientes, caja y administración) están en [esta carpeta de Drive](https://drive.google.com/drive/folders/1fuD09IzMxur56Aw6zdf3peHjwbCuTnCA?usp=sharing). El video del pitch y la demo está en [YouTube](https://youtu.be/ZHU_ixctdlU).

| Archivo | Contenido |
|---|---|
| [`docs/plan.md`](docs/plan.md) | Módulos, rutas, estructura de carpetas, estrategia de pruebas y fases |
| [`docs/decisiones.md`](docs/decisiones.md) | Decisiones técnicas y su porqué |
| [`docs/bitacora.md`](docs/bitacora.md) | Registro de cada sesión de trabajo |
| [`docs/convenciones.md`](docs/convenciones.md) | Commits, ramas y estilo de código |
| [`docs/uso-de-ia.md`](docs/uso-de-ia.md) | Cómo se usó la IA durante el desarrollo |
