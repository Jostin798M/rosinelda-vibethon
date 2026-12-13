import type { NextConfig } from "next";

// Las imágenes del catálogo vienen de Vercel Blob; next/image solo
// optimiza imágenes de dominios declarados aquí.
const medios = process.env.MEDIOS_URL ? new URL(process.env.MEDIOS_URL) : null;

const blob = "https://*.public.blob.vercel-storage.com";
const desarrollo = process.env.NODE_ENV !== "production";

/**
 * Política de contenido: de dónde puede cargar cosas la página. Solo lo
 * que la app usa de verdad: Vercel Blob (fotos y videos), los mapas de
 * OpenStreetMap y Google Maps (el mapa del local) y la barra de Vercel en
 * las vistas previas. Ninguna página se puede meter en un iframe ajeno.
 * Los scripts propios (tema y carga) van en línea: con componentes en
 * caché no se puede usar un nonce por petición.
 */
const politica = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://vercel.live${desarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${blob} https://tile.openstreetmap.org https://vercel.com https://vercel.live`,
  `media-src 'self' blob: ${blob}`,
  "font-src 'self' data: https://vercel.live",
  `connect-src 'self' ${blob} https://blob.vercel-storage.com https://vercel.com https://nominatim.openstreetmap.org https://vercel.live wss://ws-us3.pusher.com`,
  "frame-src https://www.google.com https://vercel.live",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(desarrollo ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const cabeceras = [
  { key: "Content-Security-Policy", value: politica },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: cabeceras }];
  },
  cacheComponents: true,
  // Dirección de Blob también para el navegador (recortes del armador).
  env: { NEXT_PUBLIC_MEDIOS_URL: process.env.MEDIOS_URL ?? "" },
  // El PDF del informe se arma en el servidor con su propio motor.
  serverExternalPackages: ["@react-pdf/renderer"],
  partialPrefetching: true,
  reactCompiler: true,
  // Oculta la burbuja de Next.js en desarrollo (en producción nunca aparece).
  // Los errores de compilación y de ejecución se siguen mostrando.
  devIndicators: false,
  // Permite forbidden() para mostrar la pantalla 403 cuando falta permiso.
  experimental: {
    authInterrupts: true,
    // Next avisa (con un globo en desarrollo) cuando una navegación espera
    // a los datos en vez de mostrar un esqueleto. En el panel es a propósito:
    // medido, esperar ~300 ms con la página anterior es más rápido que
    // mostrar un esqueleto y esperar a que termine la animación (D18).
    // Solo se validan las páginas que exporten `instant`.
    instantInsights: { validationLevel: "manual-warning" },
    // Las fotos llegan reducidas desde el navegador (~300 KB), pero se deja
    // margen para una foto que no se pudo reducir. Se valida en el servidor.
    serverActions: { bodySizeLimit: "4mb" },
    // Una página ya visitada se vuelve a mostrar desde la memoria del
    // navegador durante 30 s, sin pedirla otra vez al servidor: ir de Caja a
    // Inventario y volver es instantáneo. Cobrar, ajustar stock o tocar mesas
    // llama a revalidatePath, que borra esa memoria, así que lo propio nunca
    // se ve viejo; lo que cambie otra persona aparece en máximo 30 s.
    staleTimes: { dynamic: 30 },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // 90 para las fotos de la vitrina del login (miniaturas nítidas).
    qualities: [75, 90],
    remotePatterns: medios
      ? [{ protocol: "https", hostname: medios.hostname }]
      : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
