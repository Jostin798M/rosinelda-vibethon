import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { PaginaLegal } from "@/components/sitio/pagina-legal";

export const metadata = {
  title: "Términos y condiciones",
  description:
    "Cómo funciona el sitio de Rosinelda: precios, promociones, pedidos por WhatsApp y uso del contenido.",
  alternates: { canonical: "/terminos" },
};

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
