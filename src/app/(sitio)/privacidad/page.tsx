import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { PaginaLegal } from "@/components/sitio/pagina-legal";
import { metadatosDePagina } from "@/lib/sitio-url";

export const metadata = metadatosDePagina({
  ruta: "/privacidad",
  titulo: "Política de privacidad",
  descripcion:
    "Qué datos personales recoge Rosinelda, para qué los usa y cómo pedir que los corrijamos o los borremos.",
});

export default function Privacidad() {
  return (
    <Escena>
      <Suspense fallback={<div className="min-h-dvh" />}>
        <PaginaLegal
          clave="legal.privacidad"
          antes="Política de"
          resaltado="privacidad"
        />
      </Suspense>
    </Escena>
  );
}
