import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/sitio-url";

/** El sitio público se indexa; el panel, el ingreso y la API, no. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/panel", "/ingresar", "/api", "/llamados"],
    },
    sitemap: `${URL_SITIO}/sitemap.xml`,
  };
}
