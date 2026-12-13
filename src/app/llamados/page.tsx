import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { numerosDeLlamado } from "@/datos/preparacion";
import { db } from "@/db";
import { urlMedio } from "@/lib/medios";
import { Pantalla } from "./pantalla";

export const metadata: Metadata = {
  title: "Llamados",
  robots: { index: false, follow: false },
};

/** La pantalla de la TV: qué número se prepara y cuál ya se puede retirar. */
export default function Llamados() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-cacao" />}>
      <Inicial />
    </Suspense>
  );
}

async function Inicial() {
  await connection();
  return (
    <Pantalla
      inicial={await numerosDeLlamado(db)}
      logo={urlMedio("sitio/logo-insignia.png")}
    />
  );
}
