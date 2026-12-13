import { inArray } from "drizzle-orm";
import { z } from "zod";
import type { DbOTx } from "@/db/conexion";
import { textoSitio } from "@/db/esquema";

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

Este sitio web no tiene formularios, no pide registrarse y no usa cookies de publicidad ni de seguimiento. Los datos personales solo se recogen en el local:

- **Para tu factura:** cédula o RUC, nombre, correo, teléfono y dirección, si pides factura con tus datos.
- **Si nos escribes por WhatsApp:** tu número y lo que nos cuentas, dentro de WhatsApp.

## Para qué los usamos

- Emitir tu factura, como pide la ley tributaria.
- Responder tus pedidos y preguntas.

No vendemos ni regalamos tus datos, y no los usamos para enviarte publicidad.

## Cuánto tiempo los guardamos

Los datos de las facturas se guardan el tiempo que exige la normativa tributaria (al menos 7 años). Los mensajes de WhatsApp se quedan en esa aplicación.

## Lo que se guarda en tu navegador

El sitio recuerda en tu propio navegador si prefieres el modo claro u oscuro y si ya viste la pantalla de carga. Eso no sale de tu equipo y puedes borrarlo cuando quieras desde la configuración del navegador.

## Servicios de terceros

- **Google Maps**, para mostrar cómo llegar. Google puede usar sus propias cookies cuando ves el mapa.
- **WhatsApp**, cuando tocas un botón para escribirnos.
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

## Pedidos por WhatsApp

El sitio no vende ni cobra en línea. Al tocar «Pedir por WhatsApp» abres una conversación con nosotros; el pedido se confirma ahí y se paga en el local.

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

/** Todos los textos: lo guardado, o el original si no se cambió. */
export async function textosDelSitio(db: DbOTx): Promise<Textos> {
  const filas = await db.select().from(textoSitio);
  const guardados = new Map(filas.map((f) => [f.clave, f.valor]));
  return Object.fromEntries(
    CLAVES.map((c) => [c, guardados.get(c) ?? TEXTOS[c].porDefecto]),
  ) as Textos;
}

/** Solo lo que se cambió (para el formulario: vacío = original). */
export async function textosCambiados(db: DbOTx) {
  const filas = await db.select().from(textoSitio);
  return Object.fromEntries(filas.map((f) => [f.clave, f.valor])) as Partial<
    Record<ClaveTexto, string>
  >;
}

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

/**
 * Guarda los textos de un grupo. Si un texto queda vacío o igual al
 * original, se borra de la base y vuelve el original.
 */
export async function guardarTextos(
  db: DbOTx,
  valores: Partial<Record<ClaveTexto, string>>,
) {
  const borrar: string[] = [];
  for (const [clave, valor] of Object.entries(valores) as [
    ClaveTexto,
    string,
  ][]) {
    const limpio = valor.replace(/\r\n/g, "\n").trim();
    if (!limpio || limpio === TEXTOS[clave].porDefecto) {
      borrar.push(clave);
      continue;
    }
    await db
      .insert(textoSitio)
      .values({ clave, valor: limpio })
      .onConflictDoUpdate({
        target: textoSitio.clave,
        set: { valor: limpio, actualizadoEn: new Date() },
      });
  }
  if (borrar.length > 0)
    await db.delete(textoSitio).where(inArray(textoSitio.clave, borrar));
}

/** Rellena {nombre}, {ruc}, etc. con los datos del local. */
export function rellenar(texto: string, datos: Record<string, string | null>) {
  return texto.replace(/\{(\w+)\}/g, (todo, k: string) =>
    k in datos ? (datos[k] ?? "—") : todo,
  );
}
