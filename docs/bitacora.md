# Bitácora

Registro de cada sesión de trabajo: qué se hizo, qué se decidió y qué quedó pendiente. La más reciente va arriba.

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
