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
