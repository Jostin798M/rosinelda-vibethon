"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { VOLVER } from "@/components/movimiento/tipos";
import { authCliente } from "@/lib/auth-cliente";
import { iniciarSalida } from "./salida";

export function BotonSalir({ logo, nombre }: { logo: string; nombre: string }) {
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
        // un menú modal abierto quedaría encima de la capa de salida y,
        // con el panel oculto, bloquearía el login.
        e.currentTarget.closest("dialog")?.close();
        setCerrando(true);
        const avisar = iniciarSalida(logo, nombre.split(" ")[0] ?? "");
        // Un momento mínimo para que se vea la despedida.
        await Promise.all([
          authCliente.signOut(),
          new Promise((r) => setTimeout(r, 1400)),
        ]);
        setCerrando(false);
        iniciarNavegacion(() => {
          router.replace("/ingresar", { transitionTypes: VOLVER });
          router.refresh();
        });
        avisar();
      }}
      className="text-sm text-leche/70 underline-offset-4 hover:text-leche hover:underline disabled:opacity-60"
    >
      {saliendo ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}
