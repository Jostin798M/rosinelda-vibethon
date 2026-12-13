import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { Cinta } from "@/components/sitio/cinta";
import { CintaSabores } from "@/components/sitio/cinta-sabores";
import { EnRedes } from "@/components/sitio/en-redes";
import { Goteo } from "@/components/sitio/goteo";
import {
  enlaceTelefono,
  enlaceWhatsapp,
  Frutas,
  IconoWhatsapp,
  Marco,
} from "@/components/sitio/marco";
import { Nosotros } from "@/components/sitio/nosotros";
import { promocionesEnVitrina } from "@/components/sitio/promos-vitrina-datos";
import { Sello } from "@/components/sitio/sello";
import { SigueRaton } from "@/components/sitio/sigue-raton";
import { TarjetaProducto } from "@/components/sitio/tarjeta-producto";
import { VitrinaPromos } from "@/components/sitio/vitrina-promos";
import { abiertoAhora, datosDelSitio } from "@/datos/sitio";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { MEDIOS_URL, urlMedio } from "@/lib/medios";
import { URL_SITIO } from "@/lib/sitio-url";

/** La portada es la dirección oficial del sitio. */
export const metadata = { alternates: { canonical: "/" } };

export default function Inicio() {
  return (
    <Escena>
      <Suspense fallback={<div className="min-h-dvh bg-fucsia" />}>
        <Portada />
      </Suspense>
    </Escena>
  );
}

/** Subrayado a mano alzada que se dibuja al aparecer. */
function Trazo({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 24"
      preserveAspectRatio="none"
      className={`trazo pointer-events-none absolute -bottom-3 left-0 h-4 w-full ${className}`}
    >
      <path
        d="M4 16 C 60 4, 120 22, 180 10 S 270 8, 296 14"
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

async function Portada() {
  // Se lee en cada visita: lo que se cambia en el panel se ve al recargar.
  await connection();
  const ahora = new Date();
  const {
    local,
    textos,
    medios,
    publicaciones,
    categorias,
    sabores,
    heladoDelDia,
    favorito,
    promociones,
  } = await datosDelSitio(db, ahora);
  const horario = abiertoAhora(local.horario, ahora);
  const whatsapp = enlaceWhatsapp(local);
  const telefono = enlaceTelefono(local);
  // Al punto exacto si hay coordenadas: el texto de la dirección Google lo
  // entiende mal (con «y» entre calles elige otro lugar).
  const destino =
    local.latitud != null && local.longitud != null
      ? `${local.latitud},${local.longitud}`
      : local.mapaConsulta
        ? encodeURIComponent(local.mapaConsulta)
        : null;
  const fundacion = Number(textos.fundacion) || 1988;
  const anios = ahora.getFullYear() - fundacion;

  // Primero los destacados en el panel; si faltan, se completa con lo que
  // hoy hay en la vitrina, para llenar filas de cuatro.
  const todosLosProductos = categorias.flatMap((c) => c.productos);
  const vitrina = promocionesEnVitrina(promociones, todosLosProductos);
  const todos = todosLosProductos.filter(
    (p) => p.id !== favorito?.id && p.imagenUrl,
  );
  const destacados = [
    ...todos.filter((p) => p.destacado),
    ...todos.filter((p) => !p.destacado && p.estado !== "agotado"),
  ].slice(0, 8);

  // Ficha del local para Google (aparece en búsquedas y en Maps).
  const fichaGoogle = {
    "@context": "https://schema.org",
    "@type": "IceCreamShop",
    name: local.nombre,
    slogan: local.eslogan ?? undefined,
    url: URL_SITIO,
    image: `${URL_SITIO}/opengraph-image`,
    logo: urlMedio("sitio/logo-insignia.png"),
    telephone: local.telefono ?? local.whatsapp ?? undefined,
    email: local.correo ?? undefined,
    foundingDate: String(fundacion),
    servesCuisine: ["Helados", "Frutería", "Cafetería"],
    priceRange: "$",
    menu: `${URL_SITIO}/carta`,
    address: {
      "@type": "PostalAddress",
      streetAddress: local.direccion,
      addressLocality: local.ciudad,
      addressCountry: "EC",
    },
    geo:
      local.latitud != null && local.longitud != null
        ? {
            "@type": "GeoCoordinates",
            latitude: local.latitud,
            longitude: local.longitud,
          }
        : undefined,
    openingHours: horario
      ? `Mo-Su ${horario.abre}-${horario.cierra}`
      : undefined,
    sameAs: [local.facebookUrl, local.instagramUrl, local.tiktokUrl].filter(
      Boolean,
    ),
  };

  return (
    <Marco local={local}>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON propio, con < escapado.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(fichaGoogle).replace(/</g, "\\u003c"),
        }}
      />
      {/* Portada fucsia que se derrite */}
      <SigueRaton className="relative isolate bg-fucsia-fondo text-leche">
        <Frutas />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 pb-6 md:grid-cols-[1.15fr_1fr] md:gap-8 lg:gap-12 lg:pt-16">
          <div>
            <p className="palabra font-semibold tracking-[0.2em] text-leche/90 uppercase">
              {local.ciudad} · desde {fundacion}
            </p>
            <h1 className="mt-4 text-[clamp(3.2rem,8.5vw,7.2rem)] leading-[0.88] font-black [font-variation-settings:'SOFT'_100,'WONK'_1]">
              <span className="palabra [--i:1]">El</span>{" "}
              <span className="palabra [--i:2]">placer</span>{" "}
              <span className="palabra [--i:3]">de</span>{" "}
              <em className="palabra relative text-amarillo [--i:4]">
                saborear
                <Trazo className="text-leche/80" />
              </em>
            </h1>
            <p className="palabra mt-8 max-w-md text-xl text-leche/90 [--i:6]">
              {textos["portada.descripcion"]}
            </p>
            <div className="palabra mt-8 flex flex-wrap gap-3 [--i:7]">
              <Link href="/carta" className="boton-crema">
                Ver la carta
              </Link>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener"
                  className="boton-borde-menta"
                >
                  <IconoWhatsapp />
                  Pedir por WhatsApp
                </a>
              )}
            </div>
            {horario && (
              <p className="palabra mt-7 inline-flex items-center gap-2.5 rounded-full bg-cacao/30 px-4 py-2 font-semibold [--i:8]">
                <span
                  aria-hidden
                  className={`relative size-2.5 rounded-full ${horario.abierto ? "bg-[#7dffb0]" : "bg-crema/40"}`}
                >
                  {horario.abierto && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-[#7dffb0]" />
                  )}
                </span>
                {horario.abierto
                  ? `Abierto ahora, hasta las ${horario.cierra}`
                  : `Cerrado ahora. Abrimos a las ${horario.abre}`}
              </p>
            )}
          </div>
          <div className="profundo relative mx-auto w-full max-w-[16rem] [--prof:-0.6] sm:max-w-xs lg:max-w-md">
            <video
              autoPlay
              muted
              loop
              playsInline
              poster={
                medios["poster-portada"] ?? favorito?.imagenUrl ?? undefined
              }
              aria-label="Copas y postres de Rosinelda"
              className="aspect-[4/5] w-full rotate-2 rounded-t-full rounded-b-[3rem] border-[10px] border-leche bg-leche object-cover shadow-[0_40px_60px_-30px_rgb(61_28_12/0.7)]"
            >
              <source
                src={
                  medios["video-portada"] ??
                  urlMedio("sitio/todos-los-productos-vertical.mp4")
                }
                type="video/mp4"
              />
            </video>
            <Sello
              id="sello-portada"
              texto="Fruta natural · Hecho en Ibarra · "
              className="absolute -bottom-5 -left-3 size-28 rounded-full bg-amarillo text-cacao shadow-lg sm:-left-8 sm:size-32 lg:-bottom-6 lg:size-40"
            >
              <p className="text-center leading-none">
                <span className="block font-titulo text-4xl font-black lg:text-5xl">
                  {anios}
                </span>
                <span className="text-sm font-bold">años</span>
              </p>
            </Sello>
          </div>
        </div>
      </SigueRaton>
      <Goteo
        variante={1}
        color="var(--color-fucsia-fondo)"
        className="-mt-px"
      />

      <Nosotros
        anios={anios}
        productos={categorias.reduce((t, c) => t + c.productos.length, 0)}
        textos={textos}
        fotos={[favorito, ...todos]
          .filter((p) => p?.imagenUrl)
          .slice(0, 3)
          .map((p, i) => {
            // Si administración eligió una foto para ese lugar, va esa.
            const propia =
              medios[
                `nosotros-${i + 1}` as
                  | "nosotros-1"
                  | "nosotros-2"
                  | "nosotros-3"
              ];
            return propia
              ? { src: propia, nombre: "Rosinelda" }
              : { src: p?.imagenUrl ?? "", nombre: p?.nombre ?? "" };
          })}
      />

      <div className="mt-6 mb-16">
        <Cinta
          frases={textos["cinta.frases"]
            .split("\n")
            .map((f) => f.trim())
            .filter(Boolean)}
        />
      </div>

      {/* El más pedido */}
      {favorito && (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-20">
          <Sello
            id="sello-favorito"
            texto="El más pedido esta semana · ✦ · "
            className="mx-auto aspect-square w-full max-w-md text-fucsia-texto"
          >
            <div className="relative aspect-square w-[74%] min-w-56 overflow-hidden rounded-full border-8 border-papel shadow-[0_30px_50px_-25px_rgb(61_28_12/0.6)] sm:min-w-72">
              {favorito.imagenUrl && (
                <Image
                  src={favorito.imagenUrl}
                  alt={favorito.nombre}
                  fill
                  sizes="(min-width: 1024px) 30vw, 70vw"
                  className="object-cover"
                />
              )}
            </div>
          </Sello>
          <div>
            <p className="font-semibold tracking-[0.2em] text-fucsia-texto uppercase">
              La favorita de Ibarra
            </p>
            <h2 className="mt-3 text-[clamp(2.8rem,6vw,5rem)] leading-[0.9] font-black [font-variation-settings:'SOFT'_100]">
              {favorito.nombre}
            </h2>
            {favorito.descripcion && (
              <p className="mt-5 max-w-md text-xl text-chocolate-700">
                {favorito.descripcion}
              </p>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <span className="-rotate-6 rounded-[40%_60%_55%_45%/55%_45%_55%_45%] bg-amarillo px-7 py-5 text-cacao font-titulo text-4xl font-black tabular-nums shadow-[0_10px_0_-2px_rgb(61_28_12/0.15)]">
                {formatearDolares(favorito.precioCentavos)}
              </span>
              <p className="max-w-[14rem] text-chocolate-600">
                Lo elegimos con las ventas reales de la caja, no a dedo.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Sabores de hoy, en foto */}
      <div className="mt-8 mb-14">
        <CintaSabores sabores={sabores} />
      </div>

      {/* Helado del día: el sabor que más salió esta semana */}
      {heladoDelDia && (
        <section
          aria-labelledby="helado-del-dia"
          className="mx-auto mb-6 max-w-6xl px-5"
        >
          <div className="relative flex flex-col items-center gap-6 rounded-[2rem] border border-chocolate/10 bg-papel p-6 text-center shadow-[0_20px_40px_-30px_rgb(61_28_12/0.5)] sm:flex-row sm:gap-8 sm:p-8 sm:text-left">
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 -rotate-3 rounded-full bg-amarillo px-4 py-1.5 text-sm font-bold tracking-wide text-cacao uppercase shadow-[0_6px_0_-2px_rgb(61_28_12/0.15)] sm:left-8 sm:translate-x-0">
              Helado del día
            </span>
            <span className="relative block size-32 shrink-0 overflow-hidden rounded-full ring-8 ring-crema shadow-[0_18px_30px_-16px_rgb(61_28_12/0.6)] sm:size-36">
              <Image
                src={heladoDelDia.imagenUrl}
                alt={`Bola de ${heladoDelDia.nombre.toLowerCase()}`}
                fill
                sizes="144px"
                className="object-cover"
              />
            </span>
            <div className="min-w-0 flex-1">
              <h2
                id="helado-del-dia"
                className="text-[clamp(2.4rem,5vw,3.6rem)] leading-none font-black [font-variation-settings:'SOFT'_100]"
              >
                {heladoDelDia.nombre}
              </h2>
              <p className="mt-3 max-w-xl text-lg text-chocolate-700">
                El sabor que más pidieron esta semana: salió en{" "}
                {heladoDelDia.ventas}{" "}
                {heladoDelDia.ventas === 1 ? "pedido" : "pedidos"}, entre bolas
                y copas. Lo calcula la caja cada día.
              </p>
            </div>
            <span className="shrink-0 rotate-3 rounded-[40%_60%_55%_45%/55%_45%_55%_45%] bg-fucsia-700 px-6 py-4 text-center leading-none font-titulo text-3xl font-black text-white tabular-nums">
              {formatearDolares(heladoDelDia.precioCentavos)}
              <span className="block font-sans text-xs font-semibold tracking-wide uppercase">
                la bola
              </span>
            </span>
          </div>
        </section>
      )}

      {/* De la vitrina */}
      {destacados.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-[clamp(2.6rem,5vw,4rem)] leading-none font-black [font-variation-settings:'SOFT'_100]">
              De la{" "}
              <span className="relative text-fucsia">
                vitrina
                <Trazo className="text-amarillo" />
              </span>
            </h2>
            <Link href="/carta" className="boton-principal">
              Ver toda la carta
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 min-[340px]:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {destacados.map((p) => (
              <TarjetaProducto key={p.id} p={p} mediosUrl={MEDIOS_URL} />
            ))}
          </div>
        </section>
      )}

      {/* Promociones, en una franja celeste que se derrite */}
      <section id="promociones" className="mt-10 scroll-mt-16 bg-franja-promo">
        <Goteo
          variante={2}
          color="var(--color-crema)"
          hacia="var(--color-franja-promo)"
          className="-mt-px"
        />
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-10">
          <h2 className="mb-8 text-[clamp(2.6rem,5vw,4rem)] leading-none font-black [font-variation-settings:'SOFT'_100]">
            Promociones
          </h2>
          {vitrina.length ? (
            <VitrinaPromos promos={vitrina} mediosUrl={MEDIOS_URL} />
          ) : (
            <p className="max-w-lg text-xl text-chocolate-700">
              Hoy no tenemos promociones. Pásate igual: la vitrina siempre está
              llena y las copas siguen siendo enormes.
            </p>
          )}
        </div>
      </section>
      <Goteo
        variante={3}
        color="var(--color-franja-promo)"
        className="-mt-px"
      />

      <EnRedes
        publicaciones={publicaciones}
        perfiles={(
          [
            ["instagram", local.instagramUrl],
            ["facebook", local.facebookUrl],
            ["tiktok", local.tiktokUrl],
          ] as const
        )
          .filter(([, url]) => url)
          .map(([red, url]) => ({ red, url: url ?? "" }))}
      />

      {/* Visítanos */}
      <section
        id="visitanos"
        className="mx-auto max-w-6xl scroll-mt-16 px-5 py-12"
      >
        <h2 className="mb-10 text-[clamp(2.6rem,5vw,4rem)] leading-none font-black [font-variation-settings:'SOFT'_100]">
          Te esperamos
        </h2>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <div className="space-y-6 text-lg">
            <dl className="space-y-6">
              <div>
                <dt className="font-bold text-fucsia-texto">Dirección</dt>
                <dd className="text-chocolate-700">
                  {local.direccion}
                  {local.referencia && <>, {local.referencia}</>}.{" "}
                  {local.ciudad ?? "Ibarra"}.
                </dd>
              </div>
              {local.horario && (
                <div>
                  <dt className="font-bold text-fucsia-texto">Horario</dt>
                  <dd className="text-chocolate-700">{local.horario}</dd>
                </div>
              )}
              <div>
                <dt className="font-bold text-fucsia-texto">Formas de pago</dt>
                <dd className="text-chocolate-700">
                  Efectivo, tarjeta y transferencia.
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3 pt-2">
              {destino && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${destino}`}
                  target="_blank"
                  rel="noopener"
                  className="boton-principal"
                >
                  Cómo llegar
                </a>
              )}
              {telefono && (
                <a href={telefono} className="boton-suave">
                  Llamar al {local.telefono}
                </a>
              )}
            </div>
          </div>
          {destino && (
            <div className="rotate-1 rounded-[2.5rem] bg-papel p-3 shadow-[0_30px_50px_-30px_rgb(61_28_12/0.5)]">
              <iframe
                title="Mapa de Rosinelda en Ibarra"
                src={`https://www.google.com/maps?q=${destino}&z=17&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="aspect-[4/3] w-full rounded-[2rem] bg-crema-200"
              />
            </div>
          )}
        </div>
      </section>
    </Marco>
  );
}
