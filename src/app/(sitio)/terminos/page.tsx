import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { PaginaLegal } from "@/components/sitio/pagina-legal";
import { metadatosDePagina } from "@/lib/sitio-url";

export const metadata = metadatosDePagina({
  ruta: "/terminos",
  titulo: "Términos y condiciones",
  descripcion:
    "Cómo funciona el sitio de Rosinelda: precios, promociones, pedidos desde el sitio y por WhatsApp, y uso del contenido.",
});

export default function Terminos() {
  return (
    <Escena>
      <Suspense fallback={<div className="min-h-dvh" />}>
        <PaginaLegal
          clave="legal.terminos"
          antes="Términos y"
          resaltado="condiciones"
        />
      </Suspense>
    </Escena>
  );
}
