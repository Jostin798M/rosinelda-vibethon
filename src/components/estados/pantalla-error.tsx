"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Lo que se ve cuando una página falla: qué pasó en palabras simples, un
 * botón para reintentar y el código del error para buscarlo en los
 * registros. Nunca muestra el detalle técnico al usuario.
 */
export function PantallaError({
  error,
  retry,
  volver,
}: {
  error: unknown;
  retry: () => void;
  volver: { href: string; texto: string };
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest =
    typeof error === "object" && error && "digest" in error
      ? String(error.digest)
      : null;
  const sinConexion =
    typeof navigator !== "undefined" && navigator.onLine === false;
  return (
    <div
      role="alert"
      className="mx-auto my-10 max-w-lg rounded-3xl border border-chocolate/10 bg-papel p-8 text-center"
    >
      <p className="font-titulo text-3xl">
        {sinConexion ? "Sin conexión" : "Algo no salió bien"}
      </p>
      <p className="mt-3 text-chocolate-600">
        {sinConexion
          ? "Revisa el internet del equipo y vuelve a intentar. Nada se perdió: lo que no se guardó, no se cobró."
          : "No pudimos cargar esta parte. Vuelve a intentar; si sigue pasando, avisa a administración con el código de abajo."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-full bg-chocolate px-6 py-3 font-semibold text-crema"
        >
          Volver a intentar
        </button>
        <Link
          href={volver.href}
          className="rounded-full border border-chocolate/20 px-6 py-3 font-semibold hover:border-chocolate"
        >
          {volver.texto}
        </Link>
      </div>
      {digest && (
        <p className="mt-5 font-mono text-xs text-chocolate-600">
          Código: {digest}
        </p>
      )}
    </div>
  );
}
