"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authCliente } from "@/lib/auth-cliente";

export function BotonSalir() {
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  return (
    <button
      type="button"
      disabled={saliendo}
      onClick={async () => {
        setSaliendo(true);
        await authCliente.signOut();
        router.replace("/ingresar");
        router.refresh();
      }}
      className="text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline disabled:opacity-60"
    >
      {saliendo ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}
