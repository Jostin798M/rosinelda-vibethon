"use client";

import { PantallaError } from "@/components/estados/pantalla-error";

export default function ErrorPanel(props: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <PantallaError
      {...props}
      volver={{ href: "/panel", texto: "Ir al inicio" }}
    />
  );
}
