import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { HistorialAnimado } from "@/components/movimiento/historial-animado";
import { ScriptCarga } from "@/components/sitio/script-carga";
import { ScriptTema } from "@/components/tema/script-tema";
import { URL_SITIO } from "@/lib/sitio-url";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  display: "swap",
});

const DESCRIPCION =
  "Helados de fruta natural, copas, frutería y café en Ibarra desde 1988. Mira la carta, las promociones del día y pide por WhatsApp.";

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: {
    default: "Rosinelda · Heladería, frutería y cafetería en Ibarra",
    template: "%s · Rosinelda, heladería en Ibarra",
  },
  description: DESCRIPCION,
  applicationName: "Rosinelda",
  // Código de Google Search Console (método «etiqueta HTML»), para pedir
  // a Google que indexe el sitio y enviarle el sitemap.
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  keywords: [
    "heladería Ibarra",
    "helados de fruta",
    "copas de helado",
    "frutería",
    "cafetería Ibarra",
    "Rosinelda",
  ],
  openGraph: {
    type: "website",
    locale: "es_EC",
    siteName: "Rosinelda",
    title: "Rosinelda · El placer de saborear",
    description: DESCRIPCION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rosinelda · El placer de saborear",
    description: DESCRIPCION,
  },
};

export const viewport: Viewport = {
  themeColor: "#e81f76",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-EC"
      // Next desactiva el scroll suave mientras cambia de página: solo se
      // usa al saltar a una sección (#nosotros, #promociones, la carta).
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${sourceSans.variable}`}
      // El script de tema pone data-tema antes de que React hidrate.
      suppressHydrationWarning
    >
      <head>
        <ScriptTema />
        <ScriptCarga />
      </head>
      <body className="flex min-h-dvh flex-col">
        <HistorialAnimado />
        {children}
      </body>
    </html>
  );
}
