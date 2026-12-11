import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Compartido } from "@/components/movimiento/compartido";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { urlMedio } from "@/lib/medios";
import { obtenerSesion } from "@/lib/sesion";
import { FormularioIngreso } from "./formulario-ingreso";

export const metadata: Metadata = {
  title: "Ingreso del personal · Rosinelda",
  robots: { index: false, follow: false },
};

/** Si ya hay sesión, no tiene sentido mostrar el login. */
async function RedirigirSiHaySesion() {
  if (await obtenerSesion()) redirect("/panel");
  return null;
}

export default function Ingresar() {
  return (
    <Escena>
      {/* overflow-clip: mientras los bloques entran (bajan unos px) no debe
          aparecer una barra de desplazamiento por un instante. */}
      <main className="grid min-h-dvh grid-rows-[auto_1fr] overflow-clip lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
        <Suspense>
          <RedirigirSiHaySesion />
        </Suspense>

        {/* Foto real en marco de arco: arriba en el celular, a la izquierda en computador. */}
        <div className="entrada relative px-4 pt-4 lg:p-6">
          <div className="relative h-44 overflow-hidden rounded-b-[2.5rem] rounded-t-[1.25rem] sm:h-64 lg:h-full lg:rounded-b-[1.5rem] lg:rounded-t-[50vw]">
            <Image
              src={urlMedio("productos/copa-rosinelda.webp")}
              alt="Copa Rosinelda servida en la mesa del local"
              fill
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="animate-[acercar_1.6s_var(--ease-suave)_both] object-cover"
            />
          </div>
        </div>

        <section className="flex items-start justify-center px-6 pb-10 lg:items-center lg:py-16">
          <div className="w-full max-w-sm">
            <Compartido nombre="logo-rosinelda">
              <Image
                src={urlMedio("sitio/logo-insignia.png")}
                alt="Rosinelda"
                width={72}
                height={72}
                className="relative -mt-11 mb-5 block size-[72px] rounded-full ring-4 ring-crema lg:mt-0 lg:mb-8 lg:ring-0"
              />
            </Compartido>
            <div className="entrada [--paso:1]">
              <h1 className="text-4xl leading-tight">
                Ingreso del <em className="text-fucsia">personal</em>
              </h1>
              <p className="mt-2 mb-6 text-chocolate-600 lg:mb-8">
                Caja y administración de Rosinelda.
              </p>
            </div>

            <div className="entrada [--paso:2]">
              <Suspense>
                <FormularioIngreso />
              </Suspense>
            </div>

            <div className="entrada [--paso:3]">
              <Link
                href="/"
                transitionTypes={VOLVER}
                className="mt-8 inline-block text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline"
              >
                Volver al sitio
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Escena>
  );
}
