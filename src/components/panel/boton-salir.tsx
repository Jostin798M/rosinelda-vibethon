"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { VOLVER } from "@/components/movimiento/tipos";
import { authCliente } from "@/lib/auth-cliente";

export function BotonSalir() {
  const router = useRouter();
  const [cerrando, setCerrando] = useState(false);
  // Igual que en el login: el estado depende de la navegación, para que
  // el botón no quede en «Saliendo…» si Next restaura esta pantalla.
  const [navegando, iniciarNavegacion] = useTransition();
  const saliendo = cerrando || navegando;
  return (
    <button
      type="button"
      disabled={saliendo}
      onClick={async () => {
        setCerrando(true);
        await authCliente.signOut();
        setCerrando(false);
        iniciarNavegacion(() => {
          router.replace("/ingresar", { transitionTypes: VOLVER });
          router.refresh();
        });
      }}
      className="text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline disabled:opacity-60"
    >
      {saliendo ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}
