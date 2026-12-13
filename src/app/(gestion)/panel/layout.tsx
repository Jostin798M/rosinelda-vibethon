import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CampanaAvisos } from "@/components/avisos/campana-avisos";
import { AvisoConexion } from "@/components/estados/aviso-conexion";
import { Compartido } from "@/components/movimiento/compartido";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { BotonSalir } from "@/components/panel/boton-salir";
import { BotonSitio } from "@/components/panel/boton-sitio";
import { MenuMovil } from "@/components/panel/menu-movil";
import { MenuPanel } from "@/components/panel/menu-panel";
import { NOMBRE_ROL, SECCIONES } from "@/components/panel/navegacion";
import { BotonTema } from "@/components/tema/boton-tema";
import { Avatar } from "@/components/usuarios/avatar";
import { urlMedio } from "@/lib/medios";
import { puede } from "@/lib/permisos";
import { exigirSesion } from "@/lib/sesion";

export const metadata: Metadata = {
  title: { default: "Panel · Rosinelda", template: "%s · Panel Rosinelda" },
  robots: { index: false, follow: false },
};

/** Menú y datos de quien está en sesión: dependen de la petición. */
async function Usuario() {
  const { user } = await exigirSesion();
  const enlaces = SECCIONES.filter((s) => puede(user.role, s.permiso)).map(
    ({ href, titulo, icono }) => ({
      href,
      titulo,
      icono,
    }),
  );
  return (
    <div className="contents lg:flex lg:flex-1 lg:flex-col">
      <div className="hidden lg:block">
        <MenuPanel enlaces={enlaces} />
      </div>
      <div className="flex items-center gap-2 lg:hidden">
        {/* Celular: modo oscuro y «Menú» arriba a la derecha. */}
        <BotonSitio oscuro />
        <CampanaAvisos oscura />
        <BotonTema className="relative grid bg-white/10 text-leche" />
        <MenuMovil
          enlaces={enlaces}
          nombre={user.name}
          rol={NOMBRE_ROL[user.role ?? ""] ?? user.role ?? ""}
          avatar={user.image}
          logo={urlMedio("sitio/logo-insignia.png")}
        />
      </div>
      <div
        // Fijo al borde de abajo de la ventana: baja con ella cuando el
        // navegador oculta sus controles (moverse no se nota; lo que se
        // notaba era estirar todo el menú).
        className="entrada hidden border-t border-white/10 bg-cacao pt-5 lg:fixed lg:bottom-0 lg:left-5 lg:z-10 lg:block lg:w-[13.5rem] lg:pb-7"
        style={paso(enlaces.length + 1)}
      >
        <div className="flex items-center gap-3">
          <Avatar avatar={user.image} nombre={user.name} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="text-sm text-leche/60">
              {NOMBRE_ROL[user.role ?? ""] ?? user.role}
            </p>
          </div>
        </div>
        <div className="mt-5 space-y-4">
          <BotonSalir
            logo={urlMedio("sitio/logo-insignia.png")}
            nombre={user.name}
          />
        </div>
      </div>
    </div>
  );
}

function UsuarioCargando() {
  return (
    <div aria-hidden data-cargando-pagina className="flex gap-2 lg:flex-col">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className={`h-9 w-24 animate-pulse rounded-full bg-white/10 lg:block lg:w-full ${i > 1 ? "hidden" : ""}`}
        />
      ))}
    </div>
  );
}

function CargandoPagina() {
  return (
    <div aria-hidden data-cargando-pagina className="max-w-6xl space-y-4">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-crema-300/60" />
      <div className="h-5 w-96 max-w-full animate-pulse rounded-lg bg-crema-300/50" />
      <div className="mt-8 h-64 animate-pulse rounded-2xl bg-crema-300/40" />
    </div>
  );
}

export default function LayoutPanel({ children }: LayoutProps<"/panel">) {
  return (
    <Escena>
      <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr] print:block">
        {/* Computador: el menú va fijo y nunca cambia de tamaño. Cuando
            los controles del navegador se ocultan al hacer scroll, la
            ventana crece; si el menú se estirara con ella, se despegaría
            un instante por abajo. Por eso el fondo mide ya lo más alto
            posible (lvh). El bloque de la persona y «Cerrar sesión» va
            fijo al borde de abajo (ver Usuario). */}
        <aside className="group/barra sticky top-0 z-10 flex items-center justify-between gap-3 bg-cacao px-4 py-3 text-leche print:hidden lg:fixed lg:top-0 lg:left-0 lg:h-lvh lg:w-64 lg:pb-44 lg:flex-col lg:items-stretch lg:justify-start lg:gap-8 lg:px-5 lg:pt-7">
          <div className="flex items-center justify-between">
            <Link href="/panel" className="flex items-center gap-2.5">
              <Compartido nombre="logo-rosinelda">
                <Image
                  src={urlMedio("sitio/logo-insignia.png")}
                  alt=""
                  id="logo-panel"
                  width={40}
                  height={40}
                  className="rounded-full ring-2 ring-leche/20"
                />
              </Compartido>
              <span className="leading-tight">
                <span className="block font-titulo text-xl max-[25rem]:group-has-data-campana/barra:sr-only">
                  Rosinelda
                </span>
                <span className="hidden text-xs text-leche/60 lg:block">
                  Heladería · Ibarra
                </span>
              </span>
            </Link>
          </div>
          <Suspense fallback={<UsuarioCargando />}>
            <Usuario />
          </Suspense>
        </aside>
        <main className="relative overflow-clip px-4 py-6 sm:px-6 lg:col-start-2 lg:px-10 lg:py-10">
          <AvisoConexion />
          {/* Computador: modo oscuro arriba a la derecha. */}
          {/* El contenedor oculta el botón en celular: en el propio botón,
              su inline-flex le ganaba a «hidden» y salía encima del saludo. */}
          <div className="absolute top-6 right-36 z-20 hidden lg:block print:hidden">
            <BotonSitio />
          </div>
          <div className="absolute top-6 right-20 z-20 hidden lg:block print:hidden">
            <Suspense>
              <CampanaAvisos />
            </Suspense>
          </div>
          <BotonTema className="absolute top-6 right-6 z-10 hidden bg-papel text-chocolate shadow-[0_0_0_1px_rgb(61_28_12/0.12),inset_0_-2px_0_rgb(61_28_12/0.08)] hover:shadow-[0_0_0_1px_rgb(61_28_12/0.35)] print:hidden lg:grid" />
          {/*
           * Un solo límite de carga para todas las páginas del panel. Como ya
           * está en pantalla, al navegar React deja la página anterior hasta
           * que la nueva tiene sus datos y la muestra completa en una sola
           * transición. Si cada página tuviera su propio Suspense, primero
           * saldría un esqueleto y el contenido esperaría a que termine la
           * animación (medido: ~1 s más).
           */}
          <Suspense fallback={<CargandoPagina />}>{children}</Suspense>
        </main>
      </div>
    </Escena>
  );
}
