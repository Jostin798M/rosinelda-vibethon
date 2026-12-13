import { connection } from "next/server";
import { Suspense } from "react";
import { Marco } from "@/components/sitio/marco";
import { TarjetaProducto } from "@/components/sitio/tarjeta-producto";
import { datosDelSitio } from "@/datos/sitio";
import { db } from "@/db";
import { MEDIOS_URL } from "@/lib/medios";

export const metadata = { title: "Carta · Rosinelda" };

export default function PaginaCarta() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Carta />
    </Suspense>
  );
}

async function Carta() {
  await connection();
  const { local, categorias } = await datosDelSitio(db);
  return (
    <Marco local={local}>
      <div className="mx-auto max-w-6xl px-5 pt-12">
        <h1 className="text-[clamp(2.6rem,6vw,4.5rem)] leading-none">
          La carta
        </h1>
        <p className="mt-4 max-w-lg text-lg text-chocolate-700">
          Precios de hoy, con IVA. Si algo dice «Hoy no hay», se nos acabó en
          bodega: vuelve mañana.
        </p>
      </div>
      <nav
        aria-label="Categorías"
        className="sin-barra sticky top-16 z-20 mt-8 overflow-x-auto border-y border-chocolate/10 bg-crema/90 backdrop-blur-md"
      >
        <ul className="mx-auto flex max-w-6xl gap-2 px-5 py-3">
          {categorias.map((c) => (
            <li key={c.slug} className="shrink-0">
              <a
                href={`#${c.slug}`}
                className="block rounded-full border border-chocolate/15 bg-papel px-4 py-1.5 font-semibold hover:border-fucsia-700 hover:text-fucsia-700"
              >
                {c.nombre}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mx-auto max-w-6xl space-y-16 px-5 pt-10">
        {categorias.map((c) => (
          <section key={c.slug} id={c.slug} className="scroll-mt-36">
            <h2 className="mb-6 text-3xl sm:text-4xl">{c.nombre}</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {c.productos.map((p) => (
                <TarjetaProducto key={p.id} p={p} mediosUrl={MEDIOS_URL} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </Marco>
  );
}
