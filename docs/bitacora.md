# Bitácora

Registro de cada sesión de trabajo: qué se hizo, qué se decidió y qué quedó pendiente. La más reciente va arriba.

---

## 2026-12-13 · Sesión 11: publicación, sitio y pedido por WhatsApp

**Hecho**

- Primera publicación completa: respaldo de las dos bases de Turso, migraciones hasta la 0024 y claves VAPID en Vercel.
- Avisos al teléfono con Web Push, aunque el panel esté cerrado.
- Inicio con el tablero; el Informe pasa a su propia página, con descarga en PDF.
- Mapa en Ajustes para elegir la ubicación del local.
- SEO revisado: título, descripción, dirección canónica e imagen para compartir propios de cada página. Verificación de Google Search Console por variable de entorno y sitemap enviado.
- Promociones del sitio en vitrina: una lámina grande por promoción, con precio antes y después.
- Instagram del local y enlace «Ingreso del personal» en el pie, lejos del botón «Arriba».
- Armador de helados de la caja con fotos recortadas en capas en vez de dibujo SVG (D29). Barquillos clavados detrás de la bola de arriba.
- Pedido por WhatsApp desde la carta, con retiro o domicilio, hora de una lista, pin en el mapa que escribe la dirección y un enlace con QR que carga el pedido en la caja (D28).
- README al día: mapa de la base con las 36 tablas, extras, stack y el segundo cajero de demostración. Plan, decisiones y política de privacidad actualizados.

**Aprendido**

- Si cada página define su propio `openGraph`, Next ya no hereda la imagen del layout: hay que repetirla.
- En el plan gratuito de Canva no hay quitar fondo, y las generaciones tienen límite. Los recortes se hicieron en local con OpenCV; para los helados blancos (guanábana, vainilla, coco) hizo falta GrabCut con un rectángulo puesto a mano.
- El `proxy.ts` guardaba solo la ruta en `desde`, y al iniciar sesión se perdían los parámetros del enlace. Ahora guarda ruta y consulta.
- Google tarda días en indexar un sitio nuevo, aunque el sitemap salga «Correcto».

**Pendiente**

- Guardar el Instagram en la base de producción desde Ajustes.
- Probar en producción el pedido web con la caja cerrada y el QR desde un celular.
- Grabar el video del pitch sobre la URL de producción.

---

## 2026-12-12 · Sesión 10: sitio público y contenido editable

**Hecho**

- Portada, carta y 404 con helado que se derrite, frutas que siguen al mouse, cinta con los sabores de hoy y la sección «Un poco de nosotros».
- Ficha de cada producto con foto o video, precio e ingredientes; avisa si hoy va sin algún adorno.
- Pantalla de carga inicial, transiciones entre páginas y caramelo para volver arriba.
- Política de privacidad y términos, editables con un editor visual.
- Textos, imágenes y videos del sitio editables desde Ajustes, con biblioteca propia en Vercel Blob.
- Publicaciones de redes con solo pegar el enlace.

**Aprendido**

- El derretido debe medir lo que ocupa su contenedor; si no, asoman puntas o tapa textos en celulares angostos.

---

## 2026-12-12 · Sesión 9: recetas, lotes, análisis y bodega

**Hecho**

- Ingredientes básicos y adornos: sin un básico el producto no se vende; sin un adorno se vende «sin» él (D24).
- Quitar ingredientes en el carrito.
- Lotes con costo, entrada y vencimiento; mermas con motivo (D25).
- Sección Análisis: dónde se pierde plata, compras sugeridas, vencimientos, pronóstico, márgenes y cajas.
- Inventario pasa a Bodega, con Productos, Inventario y Armar helado, filtros por estado y fechas con el calendario de la app.
- Eliminar varios con deshacer y rehacer, en bodega y usuarios (D26).
- El cajero ya no ve Cierres ni Bodega, y ve solo las facturas de su turno.
- Pedir reposición desde la caja, que llega como aviso a administración.

---

## 2026-12-12 · Sesión 8: panel de gestión y cierres

**Hecho**

- Inicio de administración con las cifras del local, ordenado por urgencia, y uno propio para caja.
- Dos semanas de ventas de demostración en la semilla, para que el panel tenga datos reales que mostrar.
- Descarga del resumen en Excel.
- Revisión de los cierres que no cuadran: con visto bueno pone el local, sin él se descuenta a quien cerró (D23).
- Historial de cierres con filtros por persona, caja, estado y fechas. Administración libera cajas abandonadas.
- Selector de fecha propio.

---

## 2026-12-11 · Sesión 7: cajas, usuarios, ingreso y avisos

**Hecho**

- Cajas y turnos: elegir caja, abrirla con efectivo inicial, mover efectivo y cerrarla con conteo de billetes y monedas (D23).
- Una persona por caja; cambiarse de caja mueve el turno con su dinero y sus ventas.
- Usuarios: agregar, editar y desactivar, en tarjetas con dibujos de la casa.
- Facturas con búsqueda, filtros por forma de pago y exportación a Excel con formato.
- Cuentas bancarias para cobrar por transferencia.
- Promociones con reglas y su aplicación en caja, mesas y factura.
- Login con la estética del panel, vitrina de productos y pantallas de carga al entrar y salir.
- Tabla de avisos y campana para administración cuando una caja no cuadra.

**Aprendido**

- En Safari, los desenfoques y `:has()` en la raíz hacían lenta toda la app. Se quitaron.

---

## 2026-12-11 · Sesión 6: caja, mesas y armar helado

**Hecho**

- Venta rápida con catálogo táctil, pedido como ticket y cobro atómico; tarjeta simulada con datáfono y comprobante (D19).
- Factura imprimible, anulación por administración y validación de cédula, RUC y pasaporte.
- Mesas con rondas, cobro al final, cambio de mesa, mesas divisibles y vista desde arriba con sus sillas (D20).
- Armar helado paso a paso: base, bolas y lo de encima, como grupo de productos (D21).
- Notas por producto, por helado y para todo el pedido.
- Modo oscuro que se derrite y menú lateral color chocolate.

**Aprendido**

- Ver D22: la animación de entrada atrapaba las barras fijas, y en celulares lentos cada toque redibujaba todo el catálogo.

---

## 2026-12-11 · Sesión 5: catálogo, inventario y ajustes

**Hecho**

- Capa de datos de insumos, movimientos, categorías, productos y recetas, con direcciones legibles (slugs).
- Ajustes del local, IVA y facturación.
- Inventario con historial, ingresos y conteo físico; tipo, capacidad y foto de cada insumo.
- Disponibilidad de cada producto según la bodega.
- Fotos subidas a Vercel Blob desde los formularios; 58 fotos libres de Wikimedia Commons con sus créditos (`creditos-fotos.md`).
- Transiciones entre páginas al estilo diapositiva.

---

## 2026-12-11 · Sesión 4: transiciones y panel

**Hecho**

- Transiciones entre portada, ingreso y panel, también con Atrás y Adelante del navegador.
- El panel se construye pieza por pieza al entrar.
- Búsqueda sin tildes ni mayúsculas, por palabras.

---

## 2026-12-11 · Sesión 3: identidad y acceso

**Hecho**

- Favicon e ícono de iPhone hechos con el logo oficial. Se eliminó el de Vercel.
- Paleta y tipografías del manual de marca convertidas en variables de diseño (`globals.css`), con el contraste revisado.
- Referencias de diseño estudiadas (Salt & Straw y Venchi) y resumidas en `diseno.md`.
- Coordenadas exactas del local agregadas a la semilla, para el mapa.
- Better Auth configurado con correo y contraseña, roles admin y cajero y sin registro público.
- Tabla de permisos por rol, con 5 pruebas.
- Verificación de sesión en el servidor y `proxy.ts` hacia el login.
- Pantalla de ingreso con foto real, panel con menú por rol, lista de usuarios (solo administración) y pantalla 403.
- 8 escenarios de navegador, ejecutados en celular y en computador (16 pruebas).
- Límite de intentos de ingreso guardado en la base (migración 0001).

**Aprendido**

- Con Cache Components, todo lo que lee la sesión o la base debe ir dentro de `<Suspense>`; si no, Next avisa que la página se bloquea.
- Next agrega un elemento `role="alert"` oculto para anunciar los cambios de página. Las pruebas deben buscar los mensajes por su texto.
- En una cuadrícula con `min-h-dvh`, las filas se estiran: hay que fijar `grid-rows-[auto_1fr]` para que la foto del login mida lo que debe.

**Pendiente**

- Aplicar la migración 0001 en las bases de Turso cuando se apruebe pasar a producción.
- Fase 3: catálogo, inventario y ajustes.

---

## 2026-12-11 · Sesión 2: base de datos e infraestructura

**Hecho**

- Esquema de 18 tablas con Drizzle y su primera migración. La base rechaza por sí misma los datos imposibles (se probaron 11 casos).
- `src/lib/dinero.ts`: totales, IVA, descuentos y vuelto en centavos, con 20 pruebas.
- Semilla: 61 productos, 56 insumos, 148 líneas de receta, usuarios, promociones y publicaciones. Tiene 9 pruebas de integración contra una base real.
- Vercel: proyecto vinculado, Blob creado y variables de entorno cargadas sin pasar por el repositorio.
- Turso: bases `rosinelda` y `rosinelda-preview`, migradas y con datos.
- 95 fotos y videos optimizados subidos a Blob. Logo en versión insignia y blanca; frutas recortadas para animaciones.

**Decidido**

- Publicaciones de redes guardadas en nuestra base, sin incrustar widgets externos (D12).
- Mapa de Google sin clave y botón «Cómo llegar» (D13).
- Logo PNG oficial y paleta del manual (D14).
- Bases separadas para producción y vistas previas (D15).

**Aprendido**

- Cargar la semilla en Turso desde Ecuador tarda unos 35 s, porque cada inserción viaja a Virginia. En la venta hay que minimizar las consultas dentro de la transacción.

**Pendiente**

- Configurar Better Auth: inicio de sesión, proxy y permisos.

---

## 2026-12-11 · Sesión 1: planificación

**Hecho**

- Lectura de las bases: 8 módulos obligatorios, stack Turso + Vercel + Blob, venta atómica, dinero en centavos, commits progresivos.
- Recursos de marca ordenados fuera del repo: 24 fotos, 21 artes, 20 videos por producto y 2 completos, con nombres por producto. Se eliminaron duplicados y archivos basura de macOS. Las fotos web pasaron de 59 MB a 2,6 MB y los clips de video de 335 MB a unos 12 MB.
- Investigación pública del negocio: dirección, contacto, historia desde 1988, sabores y competencia. El reporte queda fuera del repo.
- Proyecto creado con `create-next-app` 16.5.1.
- `.gitignore` reforzado para que solo se suba código.
- Plan, decisiones y convenciones documentados.

**Decidido**

- Stack: ver `decisiones.md`.
- Separación total entre sitio público y gestión mediante grupos de rutas con layouts propios.

**Pendiente**

- Instalar la CLI de Turso y crear la base.
- Vincular el proyecto con Vercel.
- Recibir el Vibe Pack (logo SVG y 3 colores).
