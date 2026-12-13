import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { HistorialAnimado } from "@/components/movimiento/historial-animado";
import { ScriptCarga } from "@/components/sitio/script-carga";
import { ScriptTema } from "@/components/tema/script-tema";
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

export const metadata: Metadata = {
  title: "Rosinelda · Heladería, frutería y cafetería en Ibarra",
  description:
    "Helados de fruta natural, copas, frutería y café en Ibarra desde 1988.",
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
