import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Compartido } from "@/components/movimiento/compartido";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { urlMedio } from "@/lib/medios";
import { obtenerSesion } from "@/lib/sesion";
import { Bienvenida } from "./bienvenida";
import { CargaInicial } from "./carga-inicial";
import { FormularioIngreso } from "./formulario-ingreso";
import { LogoVivo } from "./logo-vivo";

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
      <main className="grid min-h-dvh grid-rows-[auto_1fr] overflow-clip lg:h-dvh lg:min-h-[40rem] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:grid-rows-1">
        <Suspense>
          <RedirigirSiHaySesion />
        </Suspense>

        <CargaInicial logo={urlMedio("sitio/logo-insignia.png")} />

        {/* Columna de chocolate con el logo como protagonista: franja de
            arriba en el celular (borde ondulado abajo) y columna izquierda en
            computador (borde ondulado a la derecha). Arriba chorrea
            chocolate, como en el cambio de tema. */}
        <aside className="ingreso-cacao relative z-10 flex flex-col items-center bg-cacao px-6 pt-10 pb-10 text-leche min-[400px]:py-12 lg:px-12 lg:py-10 xl:px-16">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="tras-carga pointer-events-none absolute inset-x-0 top-0 h-16 w-full origin-top animate-[gotear_1.8s_cubic-bezier(0.45,0,0.25,1)_both] text-white/[0.06] lg:h-28"
          >
            <path
              fill="currentColor"
              d="M0 0H100V4C97 4 96 10 95 16C94 22 90 22 89 16C88 8 86 3 82 3C78 3 77 20 75 28C73 36 68 36 67 28C66 18 64 4 60 4C55 4 54 12 52 18C50 24 46 24 45 18C44 10 41 3 37 3C33 3 32 24 30 32C28 40 23 40 22 32C21 22 19 4 15 4C11 4 10 12 8 17C6 22 2 22 1 17C0.5 12 0 6 0 4Z"
            />
          </svg>

          <p className="tras-carga relative hidden animate-[aparecer_500ms_var(--ease-suave)_300ms_both] self-start text-sm tracking-wide text-leche/60 lg:block">
            Rosinelda · panel del personal
          </p>

          <div className="relative flex flex-1 flex-col items-center justify-center lg:py-10">
            <LogoVivo>
              <Compartido nombre="logo-rosinelda">
                <Image
                  src={urlMedio("sitio/logo-insignia.png")}
                  alt="Rosinelda, heladería, frutería y cafetería desde 1988"
                  fill
                  priority
                  quality={90}
                  sizes="(min-width: 1024px) 20rem, 12rem"
                  className="rounded-full object-cover"
                />
              </Compartido>
            </LogoVivo>
            <Bienvenida />
          </div>

          <p className="tras-carga relative hidden animate-[aparecer_500ms_var(--ease-suave)_500ms_both] self-stretch border-t border-white/10 pt-6 text-center text-sm text-leche/55 lg:block">
            Heladería · frutería · cafetería · Bartolomé García y Teodoro Gómez,
            Ibarra
          </p>
        </aside>

        <section className="flex items-start justify-center px-6 pt-8 pb-10 lg:items-center lg:justify-start lg:py-16 lg:pr-12 lg:pl-[clamp(3.5rem,5vw,6rem)]">
          <div className="ingreso-tarjeta w-full max-w-sm lg:max-w-md lg:rounded-[2rem] lg:border lg:border-chocolate/10 lg:bg-papel lg:p-10 lg:shadow-[0_24px_60px_-32px_rgb(61_28_12/0.35)]">
            <div className="entrada [--paso:1]">
              <h1 className="text-[2rem] leading-tight min-[400px]:text-4xl lg:text-5xl">
                Ingreso del <em className="text-fucsia">personal</em>
              </h1>
              <p className="mt-2 mb-6 text-chocolate-600 lg:mt-3 lg:mb-8">
                Caja y administración de Rosinelda.
                <span className="hidden lg:inline">
                  {" "}
                  Con tu correo abres tu turno o entras a administrar el local.
                </span>
              </p>
            </div>

            <div className="entrada [--paso:2]">
              <Suspense>
                <FormularioIngreso logo={urlMedio("sitio/logo-insignia.png")} />
              </Suspense>
            </div>

            <div className="entrada [--paso:3]">
              <p className="mt-6 hidden text-sm text-chocolate-600 lg:block">
                ¿Olvidaste tu contraseña? Pídele a administración que te ponga
                una nueva desde Usuarios.
              </p>
              <Link
                href="/"
                transitionTypes={VOLVER}
                className="group mt-8 inline-flex items-center gap-1.5 text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline lg:mt-6 lg:flex lg:w-full lg:border-t lg:border-chocolate/10 lg:pt-6"
              >
                <Flecha
                  direccion="izquierda"
                  className="transition-transform group-hover:-translate-x-0.5"
                />
                Volver al sitio
              </Link>
              <p className="mt-4 flex gap-4 text-xs text-chocolate-600">
                <Link
                  href="/privacidad"
                  className="underline-offset-4 hover:text-fucsia-700 hover:underline"
                >
                  Privacidad
                </Link>
                <Link
                  href="/terminos"
                  className="underline-offset-4 hover:text-fucsia-700 hover:underline"
                >
                  Términos y condiciones
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
    </Escena>
  );
}
