import type { NextConfig } from "next";

// Las imágenes del catálogo vienen de Vercel Blob; next/image solo
// optimiza imágenes de dominios declarados aquí.
const medios = process.env.MEDIOS_URL ? new URL(process.env.MEDIOS_URL) : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Oculta la burbuja de Next.js en desarrollo (en producción nunca aparece).
  // Los errores de compilación y de ejecución se siguen mostrando.
  devIndicators: false,
  // Permite forbidden() para mostrar la pantalla 403 cuando falta permiso.
  experimental: {
    authInterrupts: true,
    // Las fotos llegan reducidas desde el navegador (~300 KB), pero se deja
    // margen para una foto que no se pudo reducir. Se valida en el servidor.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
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
