import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/sitio-url";

/** Las páginas públicas, para que Google las encuentre. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: URL_SITIO, changeFrequency: "daily", priority: 1 },
    { url: `${URL_SITIO}/carta`, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${URL_SITIO}/privacidad`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    { url: `${URL_SITIO}/terminos`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
