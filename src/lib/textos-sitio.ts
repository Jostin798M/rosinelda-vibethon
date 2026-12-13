import { z } from "zod";

/**
 * Textos del sitio público que administración cambia desde Ajustes. Lo
 * que viene de la base por sí solo (productos, precios, promociones,
 * sabores, datos del local) no está aquí: se edita en su propia sección.
 *
 * Solo se guarda lo que se cambió; si se deja vacío, vuelve el original.
 * En los títulos, lo que va entre *asteriscos* se resalta en color.
 */

type Tipo = "linea" | "parrafo" | "lista" | "anio" | "documento";
type Definicion = {
  etiqueta: string;
  tipo: Tipo;
  porDefecto: string;
  ayuda?: string;
  max: number;
};

const PRIVACIDAD = `Esta política explica qué datos personales recoge {nombre}, para qué los usa y cómo puedes pedir que los corrijamos o los borremos. Sigue la Ley Orgánica de Protección de Datos Personales del Ecuador.

## Quién es responsable

El responsable de tus datos es {razonSocial} (RUC {ruc}), con local en {direccion}, {ciudad}. Para cualquier pregunta sobre tus datos escríbenos {contacto}.

## Qué datos recogemos

Este sitio web no pide registrarse y no usa cookies de publicidad ni de seguimiento. Se recogen datos personales solo en estos casos:

- **Para tu factura:** cédula o RUC, nombre, correo, teléfono y dirección, si pides factura con tus datos.
- **Si nos escribes por WhatsApp:** tu número y lo que nos cuentas, dentro de WhatsApp.
- **Si envías un pedido desde el sitio:** tu nombre, teléfono, la forma de entrega, la hora y la nota; a domicilio, también la dirección, la referencia y el punto del mapa. Se guardan para que el local prepare y entregue tu pedido, y para mostrarte cómo va en tu enlace de seguimiento, que solo abre quien lo tiene.
- **Si envías tu pedido por WhatsApp:** el nombre, la dirección, la hora y la nota van solo en el mensaje que tú envías. El sitio no los guarda; el enlace para la caja lleva únicamente los productos y las cantidades.

## Para qué los usamos

- Emitir tu factura, como pide la ley tributaria.
- Responder tus pedidos y preguntas.

No vendemos ni regalamos tus datos, y no los usamos para enviarte publicidad.

## Cuánto tiempo los guardamos

Los datos de las facturas se guardan el tiempo que exige la normativa tributaria (al menos 7 años). Los datos de un pedido enviado desde el sitio, y la foto del comprobante si pagaste por transferencia, quedan en el historial del local; puedes pedirnos que los borremos. Del pago con tarjeta no recibimos ni guardamos ningún dato de la tarjeta. Los mensajes de WhatsApp se quedan en esa aplicación.

## Lo que se guarda en tu navegador

El sitio recuerda en tu propio navegador si prefieres el modo claro u oscuro, si ya viste la pantalla de carga y los productos de tu pedido mientras lo armas. Eso no sale de tu equipo y puedes borrarlo cuando quieras desde la configuración del navegador.

## Servicios de terceros

- **Google Maps**, para mostrar cómo llegar. Google puede usar sus propias cookies cuando ves el mapa.
- **WhatsApp**, cuando tocas un botón para escribirnos o envías tu pedido.
- **OpenStreetMap**, para el mapa del pedido a domicilio: si pones el pin, el punto se consulta en su buscador para escribir la dirección.
- **Vercel**, donde está alojado el sitio.

Cada uno tiene su propia política de privacidad.

## Tus derechos

Puedes pedirnos en cualquier momento:

- **Acceso:** saber qué datos tuyos tenemos.
- **Rectificación:** corregir los que estén mal.
- **Eliminación:** borrarlos, salvo los que la ley nos obliga a guardar.
- **Oposición y suspensión:** que dejemos de usarlos para algo.
- **Portabilidad:** recibirlos en un formato que puedas llevar a otro lado.

Escríbenos {contacto} y te respondemos en un máximo de 15 días. Si no quedas conforme, puedes acudir a la Superintendencia de Protección de Datos Personales.

## Cambios a esta política

Si cambiamos esta política, publicaremos aquí la versión nueva con su fecha.`;

const TERMINOS = `Estos términos explican cómo funciona el sitio web de {nombre}. Al usarlo, aceptas lo que aquí se dice.

## Qué es este sitio

Es la vitrina en línea de {nombre}, heladería, frutería y cafetería en {direccion}, {ciudad}. Sirve para ver la carta, los precios, las promociones y cómo llegar.

## Precios y disponibilidad

- Los precios están en dólares de los Estados Unidos e incluyen IVA.
- Lo que se ve en la carta es lo que hay hoy en la vitrina, pero puede acabarse durante el día.
- Si un precio del sitio no coincide con el del local por un error, vale el del local y te lo avisamos antes de cobrar.

## Promociones

Cada promoción indica sus días y fechas. Son válidas mientras dure el producto y no se acumulan con otras, salvo que se diga lo contrario.

## Pedidos

Puedes enviar tu pedido de dos formas:

- **Desde el sitio:** lo pagas ahí mismo y lo sigues con tu enlace. Si no podemos atenderlo, te lo decimos ahí con el motivo.
- **Por WhatsApp:** abres una conversación con nosotros y el pedido se confirma ahí.

Los pedidos de la web se pagan al enviarlos, con **tarjeta o transferencia**; por esta vía no recibimos efectivo. Con tarjeta el pedido pasa directo a preparación (en esta demostración el datáfono es simulado: no se cobra de verdad ni se piden datos de la tarjeta). Con transferencia subes la foto del comprobante; cuando la caja lo revisa, te escribimos por WhatsApp para confirmarlo o para decirte por qué no podemos atenderlo.

En los dos casos se paga al retirarlo en el local o al recibirlo, y los precios son los de la carta más IVA.

## Fotos

Las fotos son de nuestros productos, pero cada copa se arma a mano y puede verse un poco distinta.

## Marca y contenido

El nombre {nombre}, el logo, las fotos y los textos de este sitio son del local. No los uses para otros fines sin pedirnos permiso.

## Contacto

Para cualquier duda escríbenos {contacto}.

## Cambios

Podemos actualizar estos términos. La versión vigente es siempre la que está publicada aquí.`;

export const TEXTOS = {
  fundacion: {
    etiqueta: "Año de fundación",
    tipo: "anio",
    porDefecto: "1988",
    ayuda: "Con él se cuentan los años del sello de la portada.",
    max: 4,
  },
  "portada.descripcion": {
    etiqueta: "Texto de la portada",
    tipo: "parrafo",
    porDefecto:
      "Helados de fruta de verdad, copas que no caben en la foto, frutería y café. En la Bartolomé García y la Teodoro Gómez.",
    ayuda: "Va debajo de «El placer de saborear».",
    max: 220,
  },
  "nosotros.titulo": {
    etiqueta: "Título de «Nosotros»",
    tipo: "linea",
    porDefecto: "La esquina dulce de *Yacucalle*",
    ayuda: "Lo que va entre *asteriscos* sale en fucsia.",
    max: 70,
  },
  "nosotros.parrafo": {
    etiqueta: "Primer párrafo",
    tipo: "parrafo",
    porDefecto:
      "Desde 1988 servimos helados, copas y fruta en la Bartolomé García y la Teodoro Gómez. Somos heladería, frutería y cafetería a la vez: un lugar para sentarse, conversar y compartir.",
    max: 400,
  },
  "nosotros.parrafo2": {
    etiqueta: "Segundo párrafo",
    tipo: "parrafo",
    porDefecto:
      "Lo nuestro es sencillo y lo hacemos con cariño: fruta fresca, porciones que llenan y el mismo sabor de siempre.",
    max: 300,
  },
  "pilar1.titulo": {
    etiqueta: "Pilar 1",
    tipo: "linea",
    porDefecto: "Fruta de verdad",
    max: 40,
  },
  "pilar1.texto": {
    etiqueta: "Texto del pilar 1",
    tipo: "linea",
    porDefecto: "La escogemos a mano y no usamos saborizantes.",
    max: 120,
  },
  "pilar2.titulo": {
    etiqueta: "Pilar 2",
    tipo: "linea",
    porDefecto: "Copas generosas",
    max: 40,
  },
  "pilar2.texto": {
    etiqueta: "Texto del pilar 2",
    tipo: "linea",
    porDefecto: "De las que casi no caben en la mesa (ni en la foto).",
    max: 120,
  },
  "pilar3.titulo": {
    etiqueta: "Pilar 3",
    tipo: "linea",
    porDefecto: "Para quedarse",
    max: 40,
  },
  "pilar3.texto": {
    etiqueta: "Texto del pilar 3",
    tipo: "linea",
    porDefecto:
      "Heladería, frutería y cafetería: aquí uno se sienta sin apuro.",
    max: 120,
  },
  "cinta.frases": {
    etiqueta: "Frases de la cinta",
    tipo: "lista",
    porDefecto:
      "Fruta natural\nDesde 1988\nCopas generosas\nHecho en Ibarra\nEl placer de saborear",
    ayuda: "Una por línea. Corren en la banda café de la portada.",
    max: 400,
  },
  "legal.privacidad": {
    etiqueta: "Política de privacidad",
    tipo: "documento",
    porDefecto: PRIVACIDAD,
    max: 20_000,
  },
  "legal.terminos": {
    etiqueta: "Términos y condiciones",
    tipo: "documento",
    porDefecto: TERMINOS,
    max: 20_000,
  },
} as const satisfies Record<string, Definicion>;

export type ClaveTexto = keyof typeof TEXTOS;
export type Textos = Record<ClaveTexto, string>;
export const CLAVES = Object.keys(TEXTOS) as ClaveTexto[];

/** Grupos para el formulario de Ajustes. */
export const GRUPOS_TEXTOS = {
  sitio: [
    "fundacion",
    "portada.descripcion",
    "nosotros.titulo",
    "nosotros.parrafo",
    "nosotros.parrafo2",
    "pilar1.titulo",
    "pilar1.texto",
    "pilar2.titulo",
    "pilar2.texto",
    "pilar3.titulo",
    "pilar3.texto",
    "cinta.frases",
  ],
  legales: ["legal.privacidad", "legal.terminos"],
} as const satisfies Record<string, ClaveTexto[]>;
export type GrupoTextos = keyof typeof GRUPOS_TEXTOS;

/** Validación de un grupo: cada campo con su largo máximo. */
export function esquemaDeTextos(grupo: GrupoTextos) {
  return z.object(
    Object.fromEntries(
      GRUPOS_TEXTOS[grupo].map((c) => {
        const d: Definicion = TEXTOS[c];
        let campo = z
          .string()
          .trim()
          .max(d.max, `Máximo ${d.max.toLocaleString("es-EC")} caracteres.`);
        if (d.tipo === "anio")
          campo = campo.regex(
            /^$|^(19|20)\d{2}$/,
            "Escribe un año, por ejemplo 1988.",
          );
        return [c, campo.default("")];
      }),
    ),
  );
}

/** Rellena {nombre}, {ruc}, etc. con los datos del local. */
export function rellenar(texto: string, datos: Record<string, string | null>) {
  return texto.replace(/\{(\w+)\}/g, (todo, k: string) =>
    k in datos ? (datos[k] ?? "—") : todo,
  );
}
