import { connection } from "next/server";
import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { Goteo } from "@/components/sitio/goteo";
import { Marco } from "@/components/sitio/marco";
import { TarjetaProducto } from "@/components/sitio/tarjeta-producto";
import { datosDelSitio } from "@/datos/sitio";
import { db } from "@/db";
import { MEDIOS_URL } from "@/lib/medios";
import { metadatosDePagina } from "@/lib/sitio-url";

export const metadata = metadatosDePagina({
  ruta: "/carta",
  titulo: "Carta",
  descripcion:
    "La carta completa de Rosinelda: copas, helados de fruta natural, frutería, bebidas, café, crepes y waffles, con precios del día.",
});

export default function PaginaCarta() {
  return (
    <Escena>
      <Suspense fallback={<div className="min-h-dvh" />}>
        <Carta />
      </Suspense>
    </Escena>
  );
}

async function Carta() {
  await connection();
  const { local, categorias } = await datosDelSitio(db);
  return (
    <Marco local={local}>
      <div className="bg-fucsia-fondo text-leche">
        <div className="mx-auto max-w-6xl px-5 pt-10 pb-4">
          <h1 className="palabra text-[clamp(3rem,8vw,6rem)] leading-none font-black [font-variation-settings:'SOFT'_100,'WONK'_1]">
            La <em className="text-amarillo">carta</em>
          </h1>
          <p className="palabra mt-4 max-w-lg text-xl text-leche/90 [--i:2]">
            Precios de hoy, más IVA. Si a algo le falta un ingrediente, te lo
            decimos al abrirlo: se sirve sin él hasta que lo repongamos.
          </p>
        </div>
      </div>
      <Goteo
        variante={5}
        color="var(--color-fucsia-fondo)"
        className="-mt-px"
      />
      <nav
        aria-label="Categorías"
        className="sin-barra sticky top-16 z-20 mt-2 overflow-x-auto border-y border-chocolate/10 bg-crema/90 backdrop-blur-md"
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
            <h2 className="mb-6 text-4xl font-black [font-variation-settings:'SOFT'_100] sm:text-5xl">
              {c.nombre}
            </h2>
            <div className="grid grid-cols-1 gap-4 min-[340px]:grid-cols-2 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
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
