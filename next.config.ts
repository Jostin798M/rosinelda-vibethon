import type { NextConfig } from "next";

// Las imágenes del catálogo vienen de Vercel Blob; next/image solo
// optimiza imágenes de dominios declarados aquí.
const medios = process.env.MEDIOS_URL ? new URL(process.env.MEDIOS_URL) : null;

const nextConfig: NextConfig = {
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
