import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Compartido } from "@/components/movimiento/compartido";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { BotonSalir } from "@/components/panel/boton-salir";
import { MenuPanel } from "@/components/panel/menu-panel";
import { NOMBRE_ROL, SECCIONES } from "@/components/panel/navegacion";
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
    ({ href, titulo }) => ({
      href,
      titulo,
    }),
  );
  return (
    <>
      <MenuPanel enlaces={enlaces} />
      <div
        className="entrada hidden border-t border-chocolate/10 pt-4 lg:mt-auto lg:block"
        style={paso(enlaces.length + 1)}
      >
        <p className="font-semibold">{user.name}</p>
        <p className="text-sm text-chocolate-600">
          {NOMBRE_ROL[user.role ?? ""] ?? user.role}
        </p>
        <div className="mt-3">
          <BotonSalir />
        </div>
      </div>
    </>
  );
}

function UsuarioCargando() {
  return (
    <div aria-hidden className="flex gap-2 lg:flex-col">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-9 w-24 animate-pulse rounded-full bg-crema-300/70 lg:w-full"
        />
      ))}
    </div>
  );
}

export default function LayoutPanel({ children }: LayoutProps<"/panel">) {
  return (
    <Escena>
      <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
        <aside className="sticky top-0 z-10 flex flex-col gap-3 border-b border-chocolate/10 bg-crema-200/95 px-4 pt-3 pb-2 backdrop-blur lg:h-dvh lg:gap-6 lg:border-r lg:border-b-0 lg:px-4 lg:py-6">
          <div className="flex items-center justify-between">
            <Link href="/panel" className="flex items-center gap-2.5">
              <Compartido nombre="logo-rosinelda">
                <Image
                  src={urlMedio("sitio/logo-insignia.png")}
                  alt=""
                  width={36}
                  height={36}
                />
              </Compartido>
              <span className="font-titulo text-xl">Rosinelda</span>
            </Link>
            <div className="lg:hidden">
              <BotonSalir />
            </div>
          </div>
          <Suspense fallback={<UsuarioCargando />}>
            <Usuario />
          </Suspense>
        </aside>
        <main className="px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </Escena>
  );
}
