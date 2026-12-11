# Dirección de diseño

## Idea

**Una heladería de barrio con 35 años, no una startup.** El sitio tiene que oler a fruta y a vitrina, no a plantilla. Las fotos reales del local mandan; el diseño las enmarca y se aparta.

## Referencias y qué tomamos de cada una

| Referencia | Qué tomamos | Qué no |
|---|---|---|
| **Salt & Straw** | Titulares en serif editorial con palabras en cursiva subrayadas a mano. Fotos de producto en marcos de arco o píldora con el nombre curvado encima. Una franja que corre con los valores de la casa. Separadores ilustrados entre secciones. Fondo crema y un solo color fuerte. Casi sin íconos. | Tienda en línea, carrito para envíos y suscripciones. |
| **Venchi** | Barra superior con promesas concretas («Made in Italy since 1878 · No artificial flavors»), que aquí será «Desde 1988 · 100 % natural · Fruta fresca». Sección de historia con el año grande. Texto en café chocolate, no en negro. Frases cortas y cálidas. | Mega menú y ventanas de suscripción insistentes. |

## Paleta

Sale del manual de marca. Medido con WCAG 2.2 sobre el fondo crema:

| Token | Color | Uso | Contraste |
|---|---|---|---|
| `crema` | `#FFF7EC` | Fondo principal | — |
| `chocolate` | `#3D1C0C` | Texto | 14,4 |
| `fucsia` | `#E81F76` | Color de marca: fondos grandes, titulares grandes, franjas | 4,0 (solo texto grande) |
| `fucsia-700` | `#C0145F` | Botones y enlaces con texto chico | 5,6 |
| `azul` | `#2B5597` | Acento secundario, estados informativos | 6,9 |
| `rojo` | `#F32735` | Errores y alertas, nunca decorativo | 3,8 (solo con ícono o texto grande) |
| `celeste` | `#6BC4E8` | Fondos de acento con texto chocolate | 7,8 con chocolate |
| `amarillo` | `#F5CE3E` | Destacados («helado del día»), con texto chocolate | 10,1 con chocolate |

## Tipografía

- **Fraunces** (serif con eje «suave» y cursivas con carácter) para titulares. Combina con el logo, de trazo clásico y redondeado, sin copiar la Harrington.
- **Source Sans 3** para textos e interfaz. Es de Adobe y tiene la misma familia de proporciones que la Myriad Pro del manual, pero con licencia libre.
- Números tabulares en el panel (precios alineados).

## Reglas

1. **Pocos íconos.** Solo donde ahorran palabras en el panel (buscar, cerrar, menú). En el sitio, texto. Nunca íconos dentro de círculos de colores.
2. **Sin degradados morados, sin vidrio esmerilado, sin tarjetas iguales con la misma sombra.**
3. **Fotos reales siempre.** Un producto sin foto se muestra como texto bien compuesto, no con una imagen de relleno.
4. **Movimiento pequeño y con sentido:** algo que se derrite, una fruta que se mueve con el scroll, un número que sube. Se respeta `prefers-reduced-motion`.
5. **Textos como habla Ibarra:** directos, con datos concretos (precio, hora, dirección). Sin «descubre», «sumérgete» ni «experiencia única».
6. **El panel es otra cosa:** misma paleta, pero sobrio, denso y rápido. Botones grandes en el punto de venta, pensados para el dedo.
