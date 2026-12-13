"use client";

import { useEffect } from "react";

/**
 * Si falla el propio marco de la app. Reemplaza todo el documento, así
 * que no tiene los estilos globales: lleva los suyos, con el tema que la
 * persona eligió (claro u oscuro).
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  let oscuro = false;
  try {
    oscuro = localStorage.getItem("tema") === "oscuro";
  } catch {}
  const fondo = oscuro ? "#1a0e08" : "#fff7ec";
  const letra = oscuro ? "#f6e9d8" : "#3d1c0c";
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: fondo,
          color: letra,
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: 24,
        }}
      >
        <title>Algo no salió bien · Rosinelda</title>
        <main role="alert" style={{ maxWidth: 420 }}>
          <h1 style={{ fontFamily: "Georgia, serif", fontSize: 32 }}>
            Algo no salió bien
          </h1>
          <p style={{ opacity: 0.8, lineHeight: 1.5 }}>
            La página no pudo cargar. Vuelve a intentar en un momento.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 16,
              border: 0,
              borderRadius: 999,
              padding: "12px 24px",
              fontWeight: 600,
              background: letra,
              color: fondo,
              cursor: "pointer",
            }}
          >
            Volver a intentar
          </button>
        </main>
      </body>
    </html>
  );
}
