"use client";

import { PantallaError } from "@/components/estados/pantalla-error";

export default function ErrorSitio(props: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="px-5">
      <PantallaError
        {...props}
        volver={{ href: "/carta", texto: "Ver la carta" }}
      />
    </div>
  );
}
