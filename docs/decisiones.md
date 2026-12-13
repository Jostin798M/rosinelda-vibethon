# Decisiones técnicas

Cada decisión tiene su porqué y las alternativas que se descartaron. Si una decisión cambia, se agrega una nueva entrada en vez de borrar la anterior.

---

### D1 · Next.js 16 con App Router y TypeScript

- **Por qué:** las bases piden frontend, backend y base de datos en un solo proyecto desplegado en Vercel. Next.js hace las páginas y las rutas de API en el mismo código, y Vercel lo despliega sin configuración extra.
- **Descartado:** Vite + React con un servidor aparte, porque serían dos proyectos.

### D2 · Turso con Drizzle ORM

- **Por qué:** Turso es obligatorio. Drizzle define las tablas en TypeScript, genera las migraciones en SQL con `drizzle-kit` y ofrece `db.transaction()`, que necesitamos para la venta atómica. El flujo es parecido al de la CLI de Supabase: `turso dev` levanta una base local para desarrollar y las migraciones se aplican igual en local y en la nube.
- **Descartado:** Prisma, que funciona con Turso solo mediante un adaptador y genera un cliente más pesado para funciones serverless. Tampoco SQL a mano, que haría perder los tipos.

### D3 · Better Auth para sesiones y roles

- **Por qué:** guarda usuarios y sesiones en nuestra propia base de Turso, se conecta a Drizzle y trae un complemento de roles. Las contraseñas se guardan cifradas y las sesiones viajan en cookies seguras.
- **Descartado:** Clerk o Auth0, porque guardan los usuarios fuera de nuestra base y las bases piden que todo salga del backend propio. Hacerlo a mano también se descartó: es más código propio en una parte delicada.

### D4 · Zod para validar

- **Por qué:** cualquiera puede llamar a una API con datos falsos (precios negativos, cantidades de 1000, un producto inexistente). Zod describe la forma correcta de cada dato y la revisa en el servidor. El mismo esquema sirve para mostrar errores en el formulario.

### D5 · Tailwind CSS 4 + shadcn/ui

- **Por qué:** Tailwind permite escribir el diseño de cada tamaño de pantalla en el mismo elemento (`text-base md:text-lg`), lo que facilita cuidar el celular pantalla por pantalla. shadcn/ui copia los componentes al proyecto en vez de instalarlos como dependencia, así que podemos rediseñarlos por completo y no se ven «de plantilla». Están construidos sobre primitivas accesibles (teclado, lectores de pantalla).
- **Descartado:** Material UI y Bootstrap, porque tienen una apariencia muy reconocible y son más difíciles de personalizar a fondo.

### D6 · Animaciones: Motion + CSS nativo

- **Por qué:** Motion para gestos y transiciones con física de resorte (tarjetas, carrito, menú). Para lo demás usamos CSS: animaciones ligadas al scroll y View Transitions, que no pesan nada. Todo respeta `prefers-reduced-motion`.
- **Criterio:** animaciones pequeñas y con propósito, como algo que se derrite, una fruta que cae o un número que sube. Nada de efectos genéricos de aparición en cada bloque.

### D7 · Vitest + Playwright

- **Por qué:** Vitest prueba la lógica y la base de datos real (una base libSQL local por prueba). Playwright abre un navegador real y recorre la venta completa en tamaño de celular y de computador.

### D8 · Biome

- **Por qué:** reemplaza a ESLint y Prettier con una sola herramienta, mucho más rápida y con un solo archivo de configuración. Revisa errores comunes y deja el código con un formato uniforme.

### D9 · pnpm

- **Por qué:** instala más rápido que npm, ocupa menos disco y es estricto con las dependencias, así que no se puede usar por accidente un paquete que no está declarado. Vercel lo detecta solo por el `pnpm-lock.yaml`.

### D10 · Imágenes en Vercel Blob, no en el repositorio

- **Por qué:** las bases piden Vercel Blob. Además, el repositorio debe tener solo código. Las fotos optimizadas viven fuera del repo (`../../marca/`) y un script las sube a Blob. La URL de cada imagen se guarda en la base.

### D11 · Fuentes libres en lugar de Myriad Pro

- **Por qué:** Myriad Pro es de Adobe y su licencia no permite publicarla en un repositorio público. Se usará una alternativa libre de Google Fonts, por definir en la fase de diseño.

### D12 · Publicaciones de redes guardadas en nuestra base

- **Pedido:** mostrar en el sitio publicaciones que el local hizo en Instagram, Facebook o TikTok.
- **Decisión:** el administrador registra cada publicación desde el panel (enlace original, imagen y texto). La imagen se sube a Vercel Blob y todo se guarda en Turso. En el sitio se ve como una galería y cada tarjeta abre la publicación original.
- **Por qué:** las bases dicen que «la aplicación no consume APIs externas; todos los datos provienen del backend propio». Incrustar los widgets de Instagram o Facebook rompería esa regla. Además, sus API exigen cuentas de desarrollador y tokens que caducan. Con este diseño el contenido nunca se cae aunque cambie la red social.

### D13 · Mapa con Google Maps sin clave de API

- **Decisión:** un `iframe` de Google Maps con la búsqueda guardada en `ajuste_local.mapa_consulta`, y un botón «Cómo llegar» con el enlace oficial de rutas (`google.com/maps/dir/?api=1&destination=…`). Las dos opciones son gratuitas y no necesitan clave.
- **Por qué:** es un mapa que el navegador muestra, no un dato que la app consulte; la dirección sale de nuestra base y el administrador puede corregirla. Si la búsqueda no ubica bien el local, se guardan la latitud y la longitud exactas (ya existen las columnas).
- **Descartado:** la API de Google Maps con clave, porque requiere tarjeta de crédito para activarse.

### D14 · Logo oficial en PNG

- **Decisión del negocio:** se usa el logo de los recursos de marca, no un SVG. La paleta es la del manual de marca.
- **Versiones generadas** (fuera del repo, en Blob `sitio/`): `logo-insignia.png` (el logo circular con su fondo fucsia, recortado en círculo; es la versión principal), `logo-blanco.png` (fondo transparente, para usar sobre fucsia o café) y `logo-fondo-rosa.png` (original).
- El fucsia medido en el logo es `#EA1974`; el manual dice `#E81F76`. Se usará el del manual como color de la interfaz.

### D15 · Bases separadas para producción y vistas previas

- **Decisión:** dos bases en Turso, `rosinelda` (producción) y `rosinelda-preview` (vistas previas de cada rama en Vercel). En la computadora se usa un archivo local (`file:local.db`).
- **Por qué:** probar una rama nunca debe tocar los datos que verá el jurado.

### D16 · Acceso: permisos en el servidor, el proxy solo redirige

- **Decisión:** Better Auth con correo y contraseña, sin registro público. Los permisos de cada rol están en una sola tabla (`src/lib/permisos.ts`) que usan el menú, las páginas y la API. Cada página y cada ruta de API comprueba sesión y rol en el servidor (`src/lib/sesion.ts`); `src/proxy.ts` solo manda al login a quien llega sin cookie.
- **Por qué:** es el patrón que recomienda la guía de autenticación de Next.js 16. Si alguien se salta el menú y escribe la URL, el servidor responde 403 de todas formas.
- **Límite de intentos guardado en la base:** 5 intentos de ingreso por minuto por IP. Se guarda en Turso y no en memoria, porque en Vercel cada instancia tiene su propia memoria y el límite se podría esquivar.
- **Sesión de 12 horas:** cubre un turno de caja sin pedir la contraseña a mitad de la atención.

### D17 · El inventario: productos para todos, materia prima solo para administración

- **Decisión:** el inventario tiene dos pestañas. **Productos** la ven todos los roles. Muestra cada producto con su foto y cuántas porciones se pueden preparar con lo que hay en bodega, calculadas con su receta: «N porciones», «Quedan N» o «Agotado», y el insumo que lo limita. **Materia prima** solo la ve administración (permiso `insumos:consultar`). Muestra los insumos agrupados por tipo, con el stock contra la capacidad de bodega («600 g de 3,5 kg»).
- **Por qué:** caja y meseros necesitan saber qué pueden ofrecer, no cuántos gramos de azúcar quedan. Ver la materia prima no les ayuda a atender y expone costos y mermas. Las rutas de la bodega responden 403 aunque se escriba la URL.
- **Capacidad de bodega:** es opcional y la define administración. Sirve para que la barra muestre qué tan llena está la bodega, no solo si se pasó el mínimo. Debe ser mayor o igual que el mínimo.
- **Imágenes:** los productos usan sus fotos reales. De la materia prima solo hay foto real de la fresa; el resto muestra un recuadro con la inicial y el color de su tipo. No se generan imágenes falsas.

### D18 · Navegación del panel: esperar los datos, no mostrar un esqueleto

- **Problema medido** (versión de producción, base local): Productos tardaba ~1,65 s en mostrar su contenido. Las consultas tardaban de 5 a 30 ms y la respuesta del servidor ~300 ms. El resto era espera: cada página tenía su propio `<Suspense>`, React mostraba el esqueleto, arrancaba la transición de página y no podía mostrar los datos hasta que la animación terminara.
- **Decisión:** un solo `<Suspense>` en el layout del panel. Como ya está en pantalla, al navegar React deja la página anterior unos 300 ms y muestra la nueva completa, en una sola transición. El esqueleto solo aparece al abrir una URL directamente.
- **Animaciones más cortas:** salida 140 ms, entrada 320 ms y escalonado de 40 ms por bloque (máximo 8). Sin `filter: blur`, que con 60 tarjetas es caro de pintar en celulares.
- **Resultado:** contenido visible en ~80–430 ms (antes 1–1,7 s) y página quieta en ~1 s (antes ~2–3,5 s).
- **Consecuencia:** el validador de «navegación instantánea» de Next lo marca como aviso. Se configuró para validar solo las páginas que lo pidan (`instantInsights.validationLevel: "manual-warning"`).

### D19 · Caja: venta rápida y mesas, con un solo cobro atómico

- **Decisión:** la sección Caja tiene dos pestañas. **Venta rápida** para quien pide en el mostrador y paga al momento. **Mesas** para ir sumando rondas a una cuenta y cobrar todo al final. Las dos usan el mismo catálogo táctil, el mismo diálogo de cobro y la misma función de servidor (`cobrarPedido`).
- **Venta atómica:** en una sola transacción se crean la venta, su detalle (con nombre y precio copiados), el pago, el número de factura correlativo, la factura y el descuento de cada insumo de la receta. Si un insumo no alcanza, no queda nada a medias. Precios e IVA se leen de la base dentro de la transacción: el navegador solo manda productos y cantidades.
- **Sin cobros dobles:** cada pedido lleva una referencia (`pedidoRef`, única en la base). Un doble clic o un reintento devuelven la venta que ya existe.
- **Pago simulado:** no hay APIs externas, así que la tarjeta se decide con reglas fijas para que la demostración sea repetible. `4111 1111 1111 1111` se aprueba; terminada en `0002` se rechaza por fondos y en `0069` por el banco. Antes se revisan Luhn, vencimiento y CVV. Solo se guardan la marca y los últimos 4 dígitos. Un rechazo queda registrado como intento de pago sin venta.
- **Mesas:** la primera ronda abre la cuenta, sin un paso aparte. El índice único «una cuenta abierta por mesa» evita que dos meseros abran dos cuentas para la misma mesa. El stock se descuenta al cobrar, no al pedir: es cuando la venta existe y tiene factura.
- **Factura:** a consumidor final (`9999999999999`) o con cédula, RUC o pasaporte validados. Número `001-001-000000123` con el establecimiento y el punto de emisión de Ajustes. Es un comprobante de demostración, no se envía al SRI.
- **Anulación:** solo administración, con motivo. La factura queda anulada y los insumos vuelven a la bodega en la misma transacción.

### D20 · Mesas que se mueven, se dividen y se unen

- **Cambio de mesa:** en la cuenta, «Cambiar de mesa» lleva toda la cuenta a otra mesa con un toque. Si la mesa de destino está ocupada, las dos cuentas se juntan en una. Es lo que pasa cuando un grupo se sienta con otro.
- **Dividir y unir:** una mesa grande (por ejemplo, de 8 personas) se divide en 2 o 3 mesas más pequeñas: «Mesa 7A», «Mesa 7B». Las personas se reparten entre las partes. La mesa original queda inactiva mientras está dividida, y vuelve cuando todas sus partes quedan libres. Las partes se guardan como mesas con `padre_id`, así que las cuentas y las ventas funcionan igual que en cualquier otra mesa.
- **Quitar no es borrar:** una mesa quitada queda inactiva y se puede volver a usar. Sus cuentas y ventas anteriores no se tocan.
- **Permiso:** organizar mesas es solo de administración (`mesas:gestionar`). Cambiar una cuenta de mesa lo puede hacer caja.

### D21 · Helados armados como grupo de productos

- **Decisión:** un helado armado no es un producto nuevo. Es un grupo de productos que ya existen: la base, las bolas y lo de encima. Así cada parte usa su propio precio y su propia receta, y el inventario se descuenta bien sin crear combinaciones a mano.
- **En pantalla** el grupo se ve como un solo helado, con su dibujo. **En la factura** se desglosa por producto, que es lo que pide un comprobante.
- **Persistencia:** en ventas rápidas el grupo solo vive en pantalla. En las cuentas de mesa queda en `pedido_mesa_item.grupo`, para que la cuenta lo siga mostrando junto y se pueda quitar completo.
- **Qué es base, bola o encima** lo decide la categoría del producto (Conos y vasos, Sabores, Toppings). Si mañana agregan un sabor nuevo en el catálogo, aparece solo en el armador.

### D22 · Rendimiento en celulares

- **Barras fijas:** la animación de entrada dejaba un `transform` aplicado para siempre (fill-mode `both`), y eso atrapaba los elementos `position: fixed`. Por eso la barra «Ver pedido» quedaba al final de la página. Ahora la animación usa `backwards` y las barras se dibujan en un portal (`Flotante`).
- **Menos trabajo por toque:** cada tarjeta del catálogo es su propio componente con funciones estables. Al tocar un producto, solo se vuelve a dibujar esa tarjeta. Medido con CPU 4× más lenta: las tareas largas pasaron de 137 ms a 0 ms.
- **Listas progresivas:** se dibujan primero 12 tarjetas y el resto justo después, en una transición. Las que quedan fuera de la pantalla usan `content-visibility: auto`.
- **Sin `backdrop-blur`,** que en celulares cuesta mucho al hacer scroll. Las transiciones de página son más cortas en pantallas de menos de 768 px.
- **Ojo:** el servidor de desarrollo (`pnpm dev`) es varias veces más lento que la versión de producción, sobre todo desde un celular por la red local. Para medir velocidad hay que usar `pnpm build && pnpm start`.

### D23 · Cajas, turnos y cuadre

- **Una persona por caja.** Para cobrar hay que estar en una caja abierta (`turno_caja`), con el efectivo inicial para dar vuelto. Cada venta queda ligada a ese turno, así se sabe en qué cajón debe estar la plata.
- **Cambiarse de caja** mueve el turno completo, con su dinero y sus ventas (`traslado_turno`). Los relevos quedan en `cambio_puesto`.
- **Cierre en dos pasos:** se cuenta billete por billete y la app compara lo contado con lo esperado. Si no cuadra, sale un aviso para administración.
- **Revisión:** con visto bueno, la diferencia la asume el local. Sin visto bueno, se descuenta a quien cerró (`descuento_caja`). Administración también puede liberar una caja abandonada.

### D24 · Ingredientes básicos y adornos

- **Decisión:** cada ingrediente de la receta es *básico* o no. Si falta un básico, el producto no se vende. Si falta un adorno, se sigue vendiendo «sin» ese adorno: la caja y la carta lo avisan («Incompleto», «Por ahora va sin barquillos»).
- **Por qué:** en el local real, que se acabe el barquillo no detiene la venta de una copa. Antes, cualquier insumo agotado bloqueaba el producto.

### D25 · Lotes por vencimiento

- **Decisión:** cada ingreso de insumo es un lote (`lote_insumo`) con costo, fecha de entrada y vencimiento. Al vender se descuenta primero el lote que vence antes.
- **Para qué:** saber cuánto costó lo vendido (margen real), qué está por vencer y cuánto se perdió en mermas. Las mermas piden motivo.

### D26 · Eliminar con red de seguridad

- **Decisión:** eliminar en bodega o en usuarios guarda antes una copia exacta (`cambio_bodega`): la fila con su receta, lotes, promociones y avisos. Cada persona puede deshacer sus 3 últimos cambios y rehacerlos, como en un editor.
- **Por qué:** con una pantalla táctil, un toque equivocado no debe borrar un producto con toda su receta.

### D27 · Avisos en el panel y en el teléfono

- **Decisión:** los descuadres de caja y los pedidos de reposición de caja crean un `aviso`. Si el mismo aviso se repite, no se duplica: suma `veces`. La campana del panel se actualiza sola y suena.
- **Al teléfono:** con Web Push (claves VAPID, `suscripcion_push`), administración recibe el aviso aunque tenga el panel cerrado. No usa servicios de terceros aparte del push del propio navegador.

### D28 · Pedido por WhatsApp que llega a la caja

- **Decisión:** el sitio no vende en línea (las bases no lo piden y prohíben guardar datos reales de personas). El cliente arma su pedido en la carta y se envía como mensaje de WhatsApp. Elige retiro o domicilio y una hora de la lista del horario del local; para domicilio pone un pin en el mapa y la dirección se escribe sola.
- **Enlace para la caja:** el mensaje lleva `/panel/caja?pedido=860x2.863x1&entrega=retiro`, también como QR. Solo lleva productos y cantidades; nombre y dirección quedan en WhatsApp. No lleva precios: la caja usa los de la base. Si el cajero tiene la caja abierta, el pedido entra a su carrito; si no, espera en la pestaña y se carga al abrirla. Lo agotado no entra y se avisa.
- **Por qué no cifrarlo:** el enlace no tiene datos sensibles y solo funciona con sesión de personal. Cambiarlo a mano equivale a escribir otro mensaje, y el cajero ve el carrito antes de cobrar.

### D29 · Imágenes del armador de helados

- **Decisión:** el armador de la caja usa fotos recortadas (base, 20 sabores, salsas y toppings) en capas, no dibujos SVG. Se generaron con IA (Canva), se recortaron con OpenCV y se sirven desde Vercel Blob en WebP.
- **Por qué:** no existían fotos de estudio de cada sabor por separado. Las fotos de los productos de la carta siguen siendo reales del local.


### D30 · Preparación en pantalla, sin comanda de papel

- **Nombre:** se llama «Preparación», no «Cocina»: en Rosinelda casi todo se arma en la barra (copas, conos, jugos, café) y «Producción» se confundiría con la fabricación del helado. En la industria es un KDS (pantalla de cocina).
- **Decisión:** cada venta rápida crea una orden al cobrarse y cada ronda de mesa al pedirse (`orden_preparacion`), con número del día y tiempo estimado. La pantalla las muestra en orden de llegada y se actualiza sola cada 5 segundos.
- **Estados:** «A tiempo», «Casi listo» (desde el 70 % del estimado) y «Atrasado» cambian solos con el reloj. Quien prepara solo marca «Listo», con dos toques seguidos para que un toque sin querer no saque una orden; se puede deshacer durante 15 minutos.
- **Tiempo estimado:** segundos base por categoría (una copa 4 min, un café 2, un crepe 6; un helado armado suma sus partes). La orden toma el plato más largo completo y la mitad de los demás, y le suma lo que les falta a las órdenes pendientes repartido entre 2 personas. Entre 1,5 y 45 minutos.
- **Por qué:** ahorra papel y se ve de lejos qué va tarde. Caja le dice al cliente su número de orden al cobrar. Si se anula la venta, su orden pendiente sale de la pantalla.

### D31 · Pedidos desde el sitio, además de WhatsApp

- **Contexto:** la organización confirmó que el pedido por WhatsApp está bien y sugirió que también pueda viajar por la propia web, con Vercel y Turso.
- **Decisión:** el cliente elige al enviar. «Enviar pedido» lo guarda en `pedido_web` con nombre, teléfono, entrega y hora; «Enviar por WhatsApp» sigue igual que antes (D28) y no guarda nada.
- **En la caja:** una bandeja «Pedidos de la web» se actualiza sola cada 8 segundos. «Cargar en la caja» abre `/panel/caja?web=<clave>`: el pedido entra al carrito con su entrega, su hora y una nota con el nombre, el teléfono y la dirección para Preparación. Se cobra con el flujo normal, y dentro de la misma transacción el pedido pasa a «cobrado» con su venta. Si otra caja ya lo atendió, el cobro falla y no se guarda nada.
- **Para el cliente:** un enlace `/pedido/<clave>` (clave al azar de 16 caracteres, sin cuenta) muestra recibido, en preparación, listo o entregado, a partir de la orden de preparación de su venta. Si la caja lo rechaza, ve el motivo.
- **Cuidados:** los precios se leen de la base, no del navegador; no entra lo agotado; máximo 3 pedidos sin atender por teléfono en 15 minutos y 40 en la bandeja. Aquí no se cobra ni se toca stock: eso pasa solo al cobrar en caja.

### D32 · El pedido del sitio se paga al enviarlo: tarjeta o transferencia

- **Contexto:** D31 dejaba el cobro para la caja. Se pidió que el cliente pague desde el sitio y que por esta vía no haya efectivo.
- **Tarjeta:** el mismo datáfono simulado de la caja (no se escribe ni se guarda ningún dato de la tarjeta). Si se aprueba, `cobrarPedido` registra la venta, el pago, la factura y la salida de bodega, y la orden de preparación queda para la hora elegida; el pedido no pasa por la bandeja. La venta la registra un usuario del sistema, «Sitio web» (sin contraseña y fuera de Usuarios), porque toda venta necesita a alguien; no tiene turno de caja, así que no entra en ningún cierre. Si el banco rechaza, el pedido se borra: no queda nada a medias.
- **Transferencia:** el cliente ve las cuentas del local y el total exacto con IVA (`a_pagar_centavos`), y sube la foto del comprobante (solo imágenes, 3 MB, a Blob con un sufijo al azar). Espera en la bandeja, que ahora solo muestra transferencias, con la vista previa y el monto a transferir. «Aprobar pago» registra la venta en el turno de quien aprueba; «No se puede» la rechaza con motivo. En los dos casos se ofrece avisarle por WhatsApp (`wa.me`) con el enlace de seguimiento.
- **Además:** el cliente puede quitar ingredientes, como en la caja (se guardan en la línea y salen en la nota de preparación), y un cobro en caja de un pedido de la web nunca acepta efectivo, ni siquiera si se arma a mano.
- **Por qué:** el pedido llega pagado y la caja no tiene que perseguir el cobro; la transferencia, que no se puede verificar desde la app, queda a cargo de una persona que ve el comprobante.
