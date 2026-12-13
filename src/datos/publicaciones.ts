import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { publicacionRed, type Red } from "@/db/esquema";
import { ErrorDeNegocio } from "./errores";
import { borrarImagen, subirImagen } from "./medios";

/**
 * Publicaciones de redes en el sitio: administración pega el enlace de un
 * post y aquí se lee su vista previa (la misma imagen y texto que salen
 * al compartirlo en WhatsApp). La imagen se copia a nuestro almacenamiento
 * porque las de Instagram y Facebook caducan a los pocos días.
 *
 * TikTok tiene un servicio público oficial (oEmbed). Instagram y Facebook
 * solo dan la vista previa cuando la muestran a cualquier visitante; si
 * piden iniciar sesión, se avisa y se sube la imagen a mano.
 */

const HOSTS_RED: Record<Red, string[]> = {
  instagram: ["instagram.com", "instagr.am"],
  facebook: ["facebook.com", "fb.com", "fb.watch"],
  tiktok: ["tiktok.com"],
};
/** De dónde se acepta descargar la imagen de la vista previa. */
const HOSTS_IMAGEN = [
  "cdninstagram.com",
  "fbcdn.net",
  "fbsbx.com",
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "ibyteimg.com",
];

const deHost = (host: string, lista: string[]) =>
  lista.some((h) => host === h || host.endsWith(`.${h}`));

/**
 * Si el enlace es de una publicación (y no del perfil): el perfil daría
 * la foto de perfil y «120 seguidores…» como si fuera un post.
 */
export function esPublicacion(red: Red, url: URL) {
  const ruta = url.pathname.toLowerCase();
  const host = url.hostname.toLowerCase();
  if (red === "instagram")
    return (
      host === "instagr.am" ||
      /^\/(?:[^/]+\/)?(p|reel|reels|tv)\/[^/]+/.test(ruta)
    );
  if (red === "tiktok")
    return (
      host.startsWith("vm.") ||
      host.startsWith("vt.") ||
      /\/(video|photo)\/\d+/.test(ruta) ||
      ruta.startsWith("/t/")
    );
  // Facebook tiene muchas formas de enlazar un post.
  if (host === "fb.watch") return true;
  return (
    /\/(posts|videos|photos|reel|permalink|share|events)\b/.test(ruta) ||
    /^\/(photo|permalink|story|watch)(\.php)?\/?$/.test(ruta) ||
    url.searchParams.has("fbid") ||
    url.searchParams.has("story_fbid") ||
    url.searchParams.has("v")
  );
}

/** Qué red es un enlace; error si no es de Instagram, Facebook o TikTok. */
export function redDe(enlace: string): { url: URL; red: Red } {
  let url: URL;
  try {
    url = new URL(enlace.trim());
  } catch {
    throw new ErrorDeNegocio("Pega el enlace completo, con https://");
  }
  if (url.protocol !== "https:")
    throw new ErrorDeNegocio("El enlace debe empezar con https://");
  const host = url.hostname.toLowerCase();
  for (const [red, hosts] of Object.entries(HOSTS_RED) as [Red, string[]][])
    if (deHost(host, hosts)) {
      if (!esPublicacion(red, url))
        throw new ErrorDeNegocio(
          "Ese es el enlace del perfil, no de una publicación. Abre la publicación, toca «Compartir» › «Copiar enlace» y pégalo aquí.",
        );
      return { url, red };
    }
  throw new ErrorDeNegocio(
    "Pega un enlace de una publicación de Instagram, Facebook o TikTok.",
  );
}

/** Decodifica &amp;, &#39;, &#x1F600; y compañía. */
function decodificar(t: string) {
  const nombres: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };
  return t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (todo, e: string) => {
    if (e[0] === "#")
      return String.fromCodePoint(
        e[1]?.toLowerCase() === "x"
          ? Number.parseInt(e.slice(2), 16)
          : Number(e.slice(1)),
      );
    return nombres[e.toLowerCase()] ?? todo;
  });
}

function meta(html: string, propiedad: string) {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${propiedad}["'][^>]*>`,
    "i",
  );
  const etiqueta = html.match(re)?.[0];
  const valor = etiqueta?.match(/content=["']([^"']*)["']/i)?.[1];
  return valor ? decodificar(valor).trim() : null;
}

/**
 * Instagram pone en la descripción «123 likes, 4 comments - cuenta on
 * 12 de diciembre de 2026: "texto"». Se queda solo con el texto.
 */
function limpiarTexto(t: string | null) {
  if (!t) return null;
  const citado = t.match(/:\s*[“"]([\s\S]+)[”"]\.?\s*$/)?.[1];
  return (citado ?? t).trim().slice(0, 600) || null;
}

export type VistaPrevia = {
  red: Red;
  url: string;
  imagenOrigen: string | null;
  texto: string | null;
  publicadaEn: string | null;
};

const ESPERA = 8000;
const AGENTE = "RosineldaSitio/1.0 (vista previa de publicaciones propias)";

/** Lee la vista previa de un post. No guarda nada. */
export async function leerVistaPrevia(enlace: string): Promise<VistaPrevia> {
  const { url, red } = redDe(enlace);
  if (red === "tiktok") {
    const r = await fetch(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(url.href)}`,
      { signal: AbortSignal.timeout(ESPERA) },
    ).catch(() => null);
    const j = r?.ok
      ? ((await r.json()) as { title?: string; thumbnail_url?: string })
      : null;
    if (!j?.thumbnail_url)
      throw new ErrorDeNegocio(
        "TikTok no dejó leer ese video. Revisa que sea público o sube la imagen a mano.",
      );
    return {
      red,
      url: url.href,
      imagenOrigen: j.thumbnail_url,
      texto: limpiarTexto(j.title ?? null),
      publicadaEn: null,
    };
  }
  const r = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(ESPERA),
    headers: {
      // Se presenta con su propio nombre: si la red no muestra la vista
      // previa a un visitante cualquiera, se sube la imagen a mano.
      "User-Agent": AGENTE,
      "Accept-Language": "es-EC,es;q=0.9",
    },
  }).catch(() => null);
  if (!r?.ok || !deHost(new URL(r.url).hostname, HOSTS_RED[red]))
    throw new ErrorDeNegocio(
      "No se pudo abrir esa publicación. Revisa que sea pública o sube la imagen a mano.",
    );
  const html = (await r.text()).slice(0, 1_500_000);
  const imagen = meta(html, "og:image");
  if (!imagen)
    throw new ErrorDeNegocio(
      "La red no mostró la imagen de esa publicación (puede pedir iniciar sesión). Sube la imagen a mano.",
    );
  return {
    red,
    url: meta(html, "og:url") ?? url.href,
    imagenOrigen: imagen,
    texto: limpiarTexto(meta(html, "og:description") ?? meta(html, "og:title")),
    publicadaEn: meta(html, "article:published_time"),
  };
}

/** Descarga la imagen de la vista previa (solo de los servidores de las redes). */
export async function descargarImagen(origen: string) {
  const url = new URL(origen);
  if (url.protocol !== "https:" || !deHost(url.hostname, HOSTS_IMAGEN))
    throw new ErrorDeNegocio("Esa imagen no viene de la red social.");
  const r = await fetch(url, {
    signal: AbortSignal.timeout(ESPERA),
    headers: { "User-Agent": AGENTE },
  }).catch(() => null);
  const tipo = r?.headers.get("content-type")?.split(";")[0] ?? "";
  if (!r?.ok || !tipo.startsWith("image/"))
    throw new ErrorDeNegocio(
      "No se pudo descargar la imagen. Inténtalo de nuevo o súbela a mano.",
    );
  const datos = await r.arrayBuffer();
  return new File([datos], "publicacion", { type: tipo });
}

/** Guarda una publicación (con la imagen ya subida a nuestro almacenamiento). */
export async function crearPublicacion(
  db: DbOTx,
  datos: {
    red: Red;
    url: string;
    imagen: File;
    texto: string | null;
    publicadaEn: Date;
  },
) {
  const imagenUrl = await subirImagen(datos.imagen, "publicaciones", datos.red);
  try {
    const [p] = await db
      .insert(publicacionRed)
      .values({
        red: datos.red,
        url: datos.url,
        imagenUrl,
        texto: datos.texto,
        publicadaEn: datos.publicadaEn,
      })
      .returning({ id: publicacionRed.id });
    return p?.id;
  } catch (e) {
    await borrarImagen(imagenUrl);
    throw e;
  }
}

export function listarPublicaciones(db: DbOTx, soloActivas = false) {
  return db
    .select()
    .from(publicacionRed)
    .where(soloActivas ? eq(publicacionRed.activa, true) : undefined)
    .orderBy(desc(publicacionRed.publicadaEn), desc(publicacionRed.id));
}

export async function cambiarActivaPublicacion(
  db: DbOTx,
  id: number,
  activa: boolean,
) {
  await db
    .update(publicacionRed)
    .set({ activa })
    .where(eq(publicacionRed.id, id));
}

export async function quitarPublicacion(db: DbOTx, id: number) {
  const [p] = await db
    .delete(publicacionRed)
    .where(and(eq(publicacionRed.id, id)))
    .returning({ imagenUrl: publicacionRed.imagenUrl });
  if (p) await borrarImagen(p.imagenUrl);
}
