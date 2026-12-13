/**
 * Dirección pública del sitio, para enlaces absolutos (vista previa al
 * compartir, sitemap, datos para Google). En Vercel sale del dominio de
 * producción; en local, del servidor de desarrollo.
 */
export const URL_SITIO = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : `http://localhost:${process.env.PORT ?? 3000}`;
