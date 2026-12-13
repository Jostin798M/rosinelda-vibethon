import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Comprobante } from "@/components/factura/comprobante";
import { facturaCompleta } from "@/datos/ventas";
import { db } from "@/db";
import { idDeClave } from "@/lib/factura-publica";
import { BotonImprimir } from "./imprimir";

export const metadata: Metadata = {
  title: "Tu factura",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Consulta pública de una factura, la que abre el QR impreso. No pide
 * cuenta: la clave firmada del enlace es lo que da acceso.
 */
export default function FacturaPublica({ params }: PageProps<"/f/[clave]">) {
  return (
    <Suspense
      fallback={
        <p className="p-10 text-center text-chocolate-600">
          Buscando tu factura…
        </p>
      }
    >
      <Factura params={params} />
    </Suspense>
  );
}

async function Factura({
  params,
}: {
  params: PageProps<"/f/[clave]">["params"];
}) {
  const id = idDeClave((await params).clave);
  if (id == null) notFound();
  const f = await facturaCompleta(db, id);
  if (!f) notFound();
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12 print:p-0">
      <p className="mb-4 text-sm text-chocolate-600 print:hidden">
        Esta es tu factura de {f.local.nombre}. Puedes guardarla o imprimirla.
      </p>
      <Comprobante f={f} publica />
      <div className="mt-6 print:hidden">
        <BotonImprimir />
      </div>
    </main>
  );
}
