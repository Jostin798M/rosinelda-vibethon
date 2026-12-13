import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  enlaceTelefono,
  enlaceWhatsapp,
  Frutas,
  Marco,
} from "@/components/sitio/marco";
import { SigueRaton } from "@/components/sitio/sigue-raton";
import { TarjetaProducto } from "@/components/sitio/tarjeta-producto";
import { abiertoAhora, datosDelSitio } from "@/datos/sitio";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { MEDIOS_URL, urlMedio } from "@/lib/medios";

export default function Inicio() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Portada />
    </Suspense>
  );
}

async function Portada() {
  // Se lee en cada visita: lo que se cambia en el panel se ve al recargar.
  await connection();
  const { local, categorias, favorito, promociones } = await datosDelSitio(db);
  const horario = abiertoAhora(local.horario);
  const whatsapp = enlaceWhatsapp(local);
  const telefono = enlaceTelefono(local);
  // Primero los destacados en el panel; si faltan, se completa con lo que
  // hoy hay en la vitrina, para llenar filas de cuatro.
  const todos = categorias
    .flatMap((c) => c.productos)
    .filter((p) => p.id !== favorito?.id && p.imagenUrl);
  const destacados = [
    ...todos.filter((p) => p.destacado),
    ...todos.filter((p) => !p.destacado && p.estado !== "agotado"),
  ].slice(0, 8);

  return (
    <Marco local={local}>
      {/* Portada */}
      <SigueRaton className="relative isolate overflow-hidden">
        <Frutas />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pt-12 pb-16 lg:grid-cols-[1.05fr_1fr] lg:pt-20 lg:pb-24">
          <div>
            <p className="font-semibold tracking-wide text-fucsia-700">
              Ibarra · desde 1988
            </p>
            <h1 className="mt-3 text-[clamp(2.9rem,7vw,5.6rem)] leading-[0.95]">
              El placer de <em className="text-fucsia">saborear</em>
            </h1>
            <p className="mt-6 max-w-md text-lg text-chocolate-700">
              Helados de fruta natural, copas generosas, frutería y café, en la
              esquina de la Bartolomé García y la Teodoro Gómez.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/carta" className="boton-principal">
                Ver la carta
              </Link>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener"
                  className="boton-suave"
                >
                  Escribir por WhatsApp
                </a>
              )}
            </div>
            {horario && (
              <p className="mt-6 flex items-center gap-2 text-chocolate-700">
                <span
                  aria-hidden
                  className={`size-2.5 rounded-full ${horario.abierto ? "bg-verde" : "bg-chocolate/30"}`}
                />
                {horario.abierto
                  ? `Abierto ahora, hasta las ${horario.cierra}`
                  : `Cerrado ahora. Abrimos a las ${horario.abre}`}
              </p>
            )}
          </div>
          <div className="profundo relative [--prof:-0.5]">
            <video
              autoPlay
              muted
              loop
              playsInline
              poster={favorito?.imagenUrl ?? undefined}
              aria-label="Copas y postres de Rosinelda"
              className="aspect-[4/5] w-full rounded-[2.5rem] bg-crema-200 object-cover shadow-[0_30px_60px_-30px_rgb(61_28_12/0.5)] sm:aspect-[5/4] lg:aspect-[4/5]"
            >
              <source
                src={urlMedio("sitio/todos-los-productos-vertical.mp4")}
                media="(max-width: 639px)"
                type="video/mp4"
              />
              <source
                src={urlMedio("sitio/todos-los-productos-horizontal.mp4")}
                type="video/mp4"
              />
            </video>
          </div>
        </div>
      </SigueRaton>

      {/* El más pedido */}
      {favorito && (
        <section className="mx-auto max-w-6xl px-5 py-12">
          <div className="grid items-center gap-8 rounded-[2.5rem] bg-fucsia p-6 text-white sm:p-10 lg:grid-cols-[1fr_1.1fr]">
            <div className="relative aspect-square overflow-hidden rounded-[1.75rem] bg-white/15">
              {favorito.imagenUrl && (
                <Image
                  src={favorito.imagenUrl}
                  alt={favorito.nombre}
                  fill
                  sizes="(min-width: 1024px) 40vw, 90vw"
                  className="object-cover"
                />
              )}
            </div>
            <div>
              <p className="font-semibold text-white/85">
                El más pedido esta semana
              </p>
              <h2 className="mt-2 text-[clamp(2.4rem,5vw,4rem)] leading-none">
                {favorito.nombre}
              </h2>
              {favorito.descripcion && (
                <p className="mt-4 max-w-md text-lg text-white/90">
                  {favorito.descripcion}
                </p>
              )}
              <p className="mt-6 font-titulo text-4xl tabular-nums">
                {formatearDolares(favorito.precioCentavos)}
              </p>
              <p className="mt-2 text-sm text-white/80">
                Lo calculamos con las ventas reales de la caja.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Lo que más piden */}
      {destacados.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-4xl sm:text-5xl">De la vitrina</h2>
            <Link
              href="/carta"
              className="font-semibold text-fucsia-700 underline-offset-4 hover:underline"
            >
              Ver la carta completa
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {destacados.map((p) => (
              <TarjetaProducto key={p.id} p={p} mediosUrl={MEDIOS_URL} />
            ))}
          </div>
        </section>
      )}

      {/* Promociones */}
      <section
        id="promociones"
        className="mx-auto max-w-6xl scroll-mt-20 px-5 py-12"
      >
        <h2 className="mb-8 text-4xl sm:text-5xl">Promociones</h2>
        {promociones.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {promociones.map((p) => (
              <div key={p.id} className="factura-sombra">
                <article className="factura-papel bg-papel p-6 pb-9">
                  {p.etiqueta && (
                    <p className="font-semibold text-fucsia-700">
                      {p.etiqueta}
                    </p>
                  )}
                  <h3 className="mt-1 text-2xl">{p.titulo}</h3>
                  {p.descripcion && (
                    <p className="mt-2 text-chocolate-600">{p.descripcion}</p>
                  )}
                  {p.tipo === "precio" && p.precioPromoCentavos != null && (
                    <p className="mt-4 tabular-nums">
                      {p.productoPrecio != null && (
                        <s className="mr-2 text-chocolate-600">
                          {formatearDolares(p.productoPrecio)}
                        </s>
                      )}
                      <span className="font-titulo text-3xl text-fucsia-700">
                        {formatearDolares(p.precioPromoCentavos)}
                      </span>
                    </p>
                  )}
                </article>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-lg text-chocolate-600">
            Hoy no tenemos promociones. Pásate igual: la vitrina siempre está
            llena.
          </p>
        )}
      </section>

      {/* Visítanos */}
      <section
        id="visitanos"
        className="mx-auto max-w-6xl scroll-mt-20 px-5 py-12"
      >
        <h2 className="mb-8 text-4xl sm:text-5xl">Visítanos</h2>
        <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
          <dl className="space-y-6 text-lg">
            <div>
              <dt className="font-semibold">Dirección</dt>
              <dd className="text-chocolate-700">
                {local.direccion}
                {local.referencia && <>, {local.referencia}</>}.{" "}
                {local.ciudad ?? "Ibarra"}.
              </dd>
            </div>
            {local.horario && (
              <div>
                <dt className="font-semibold">Horario</dt>
                <dd className="text-chocolate-700">{local.horario}</dd>
              </div>
            )}
            <div>
              <dt className="font-semibold">Formas de pago</dt>
              <dd className="text-chocolate-700">
                Efectivo, tarjeta y transferencia.
              </dd>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              {local.mapaConsulta && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(local.mapaConsulta)}`}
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
          </dl>
          {local.mapaConsulta && (
            <iframe
              title="Mapa de Rosinelda en Ibarra"
              src={`https://www.google.com/maps?q=${encodeURIComponent(local.mapaConsulta)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="aspect-[4/3] w-full rounded-[2rem] border border-chocolate/10 bg-crema-200"
            />
          )}
        </div>
      </section>
    </Marco>
  );
}
