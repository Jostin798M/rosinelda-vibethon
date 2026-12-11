# Convenciones

## Commits

Formato [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), en español:

```
tipo(alcance): resumen en presente, en minúsculas, sin punto final

Cuerpo: qué cambia y POR QUÉ. Qué problema resuelve, qué se descartó,
qué falta. Líneas de 72 caracteres como máximo.
```

| Tipo | Cuándo |
|---|---|
| `feat` | Funcionalidad nueva para el usuario |
| `fix` | Corrección de un error |
| `refactor` | Cambio de código sin cambiar el comportamiento |
| `style` | Cambios visuales o de CSS |
| `test` | Pruebas |
| `docs` | Documentación |
| `chore` | Configuración, dependencias, herramientas |
| `perf` | Rendimiento |

Alcances habituales: `catalogo`, `pos`, `pagos`, `facturas`, `inventario`, `panel`, `auth`, `sitio`, `db`, `ui`.

**Reglas:**

- Un commit = un cambio con sentido propio. Si el resumen necesita «y», probablemente son dos commits.
- Cada commit debe compilar.
- Nunca se suben claves, `.env`, fotos, videos ni fuentes.

## Ramas

- `main` es la que despliega Vercel a producción. Siempre debe funcionar.
- Cada fase grande se trabaja en una rama `fase/<nombre>` y se integra a `main` cuando funciona. Vercel crea una vista previa de cada rama.

## Código

- Nombres de dominio en español (`venta`, `insumo`, `factura`); palabras técnicas de las librerías tal cual.
- Formato y lint con Biome: `pnpm lint` y `pnpm format`.
- Dinero siempre en centavos (`number` entero) y con funciones de `src/lib/dinero.ts`.
