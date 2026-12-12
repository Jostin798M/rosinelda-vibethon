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
      onClick={async (e) => {
        // Si está dentro del menú del celular, se cierra ya, sin animación:
        // la pantalla del panel queda oculta y un menú modal abierto
        // bloquearía el login.
        const menu = e.currentTarget.closest("dialog");
        setCerrando(true);
        await authCliente.signOut();
        setCerrando(false);
        menu?.close();
        iniciarNavegacion(() => {
          router.replace("/ingresar", { transitionTypes: VOLVER });
          router.refresh();
        });
      }}
      className="text-sm text-leche/70 underline-offset-4 hover:text-leche hover:underline disabled:opacity-60"
    >
      {saliendo ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}
