/**
 * Dirección pública del sitio, para enlaces absolutos (vista previa al
 * compartir, sitemap, datos para Google). En Vercel sale del dominio de
 * producción; en local, del servidor de desarrollo.
 */
export const URL_SITIO = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : `http://localhost:${process.env.PORT ?? 3000}`;

/**
 * Metadatos de una página pública: título, descripción, dirección oficial
 * (canonical) y la vista previa al compartir con su propio título y
 * dirección (si no, al compartir /carta salía la portada).
 */
export function metadatosDePagina({
  ruta,
  titulo,
  descripcion,
}: {
  ruta: string;
  titulo: string;
  descripcion: string;
}) {
  const compartido = `${titulo} · Rosinelda`;
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta },
    openGraph: {
      type: "website" as const,
      locale: "es_EC",
      siteName: "Rosinelda",
      title: compartido,
      description: descripcion,
      url: ruta,
      // La misma imagen de la portada (al definir openGraph aquí, la
      // heredada del archivo opengraph-image se pierde).
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "Rosinelda, heladería en Ibarra desde 1988",
        },
      ],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: compartido,
      description: descripcion,
    },
  };
}
