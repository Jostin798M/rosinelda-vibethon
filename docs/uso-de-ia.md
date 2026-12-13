# Uso de inteligencia artificial

Las bases fomentan el uso de IA y piden explicarlo en el README y en el pitch. Este archivo se completa a lo largo del desarrollo.

## Herramienta

**Claude Code** (modelo Claude Opus 5.5), usado desde la terminal como compañero de programación.

**ChatGPT** (generación de imágenes), solo para el video del pitch: los dibujos del avatar de quien presenta. No se usó para el código ni para la aplicación.

## Cómo se trabajó

| Tarea | Qué hizo la IA | Qué decidió o revisó la persona |
|---|---|---|
| Lectura de las bases | Resumir requisitos, criterios de evaluación y riesgos | Prioridades del proyecto |
| Recursos de marca | Ordenar, renombrar y optimizar fotos y videos; detectar duplicados | Qué material es importante |
| Investigación del negocio | Buscar información pública de Rosinelda y separar lo verificado de lo supuesto | Contenido final del sitio |
| Elección del stack | Proponer herramientas con sus alternativas | Aprobación del stack |
| Estructura | Contrastar la propuesta con la guía oficial de Next.js 16 | |
| Base de datos | Diseñar el esquema con sus restricciones y probar que rechaza datos imposibles | Reglas del negocio (recetas, IVA, facturas) |
| Diseño | Estudiar las referencias elegidas y traducir el manual de marca a variables de diseño | Referencias (Salt & Straw, Venchi), pocos íconos, logo oficial en PNG |
| Acceso | Configurar Better Auth, los permisos por rol y las pruebas de navegador | Qué puede hacer cada rol |
| Caja y mesas | Programar el punto de venta, el armador de helados, las mesas y el cuadre de caja, con pruebas de navegador | Cómo trabaja la caja real: turnos, relevos, quién cobra |
| Inventario | Recetas con ingredientes básicos y opcionales, lotes por vencimiento, deshacer y rehacer | Qué ingrediente detiene la venta y cuál no |
| Panel e informe | Tablero de inicio, informe por periodo y el PDF con explicaciones en lenguaje simple | Qué cifras necesita ver la dueña y cómo se explican |
| Imágenes del armador | Generar con IA (Canva) las fotos del cono, la canasta, el vasito, las 20 bolas y los toppings; recortarlas con OpenCV y armar las salsas a partir de las bolas | Cómo debía verse cada helado; se rehicieron las que no convencían (barquillos, toppings, bolas en la canasta) |
| Sitio y SEO | Promociones, pedido por WhatsApp, textos legales, metadatos y sitemap | Contenido final y tono |
| Avatar del pitch | Claude Code planificó el uso del avatar en el video y escribió las instrucciones (prompts) para ChatGPT. ChatGPT dibujó el avatar en estilo caricatura de líneas a partir de una foto real de quien presenta y de un video de referencia del estilo buscado | La foto y la referencia de estilo, qué versión se parece de verdad y cuáles se usan; el montaje del video no usa IA generativa |

## Límites que pusimos

- Ningún texto del sitio se publica sin revisión humana: se evitan frases genéricas de IA.
- Las fotos de los productos son reales del local. Solo las piezas del armador de helados (bases, bolas y toppings recortados) se generaron con IA, porque no existían fotos de estudio de cada sabor por separado.
- El avatar del video se dibujó con IA a partir de una foto de la propia persona que presenta, con su permiso; no representa a nadie más.
- Cada cambio se prueba antes de hacer commit.
