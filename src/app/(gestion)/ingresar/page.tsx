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
import { FormularioIngreso } from "./formulario-ingreso";
import { Saludo } from "./saludo";
import { Vitrina } from "./vitrina";

/** Productos de la casa que pasan por la vitrina del login (foto real). */
const VITRINA = [
  [
    "copa-rosinelda",
    "Copa Rosinelda",
    "La de la casa. Fresa, mora y vainilla con durazno, papaya, crema y queso rallado.",
  ],
  [
    "copa-tropical",
    "Copa Tropical",
    "Mango y maracuyá con piña y papaya, crema y dos barquillos.",
  ],
  [
    "banana-split",
    "Banana Split",
    "Banano entero con tres bolas, crema, salsa de mora y queso rallado.",
  ],
  [
    "fresas-con-crema",
    "Fresas con crema",
    "Fresas frescas con crema y queso rallado.",
  ],
  ["affogato", "Affogato", "Una bola de vainilla bañada en espresso."],
] as const;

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
      <main className="grid min-h-dvh grid-rows-[auto_1fr] overflow-clip lg:h-dvh lg:min-h-[40rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-1">
        <Suspense>
          <RedirigirSiHaySesion />
        </Suspense>

        {/* Celular: foto real en marco de arco, arriba. */}
        <div className="entrada relative px-4 pt-4 lg:hidden">
          <div className="relative h-44 overflow-hidden rounded-t-[1.25rem] rounded-b-[2.5rem] sm:h-64">
            <Image
              src={urlMedio("productos/copa-rosinelda.webp")}
              alt="Copa Rosinelda servida en la mesa del local"
              fill
              priority
              sizes="100vw"
              className="animate-[acercar_1.6s_var(--ease-suave)_both] object-cover"
            />
          </div>
        </div>

        {/* Computador: columna de chocolate como la del panel, con el mismo
            borde ondulado del menú, la copa de la casa y el local. */}
        <aside className="ingreso-cacao relative z-10 hidden flex-col bg-cacao px-12 py-10 text-leche lg:flex xl:px-16">
          <div className="flex items-center gap-3">
            <Image
              src={urlMedio("sitio/logo-insignia.png")}
              alt=""
              width={44}
              height={44}
              className="size-11 rounded-full"
            />
            <div>
              <p className="font-titulo text-2xl leading-none">Rosinelda</p>
              <p className="mt-1 text-sm text-leche/60">
                Heladería · frutería · cafetería
              </p>
            </div>
          </div>

          <Vitrina
            productos={VITRINA.map(([slug, nombre, descripcion]) => ({
              nombre,
              descripcion,
              foto: urlMedio(`productos/${slug}.webp`),
            }))}
          />
        </aside>

        <section className="flex items-start justify-center px-6 pb-10 lg:items-center lg:px-16 lg:py-16">
          <div className="ingreso-tarjeta w-full max-w-sm lg:max-w-md lg:rounded-[2rem] lg:border lg:border-chocolate/10 lg:bg-papel lg:p-10 lg:shadow-[0_24px_60px_-32px_rgb(61_28_12/0.35)]">
            <Compartido nombre="logo-rosinelda">
              <Image
                src={urlMedio("sitio/logo-insignia.png")}
                alt="Rosinelda"
                width={72}
                height={72}
                className="relative -mt-11 mb-5 block size-[72px] rounded-full ring-4 ring-crema lg:hidden"
              />
            </Compartido>
            <div className="entrada [--paso:1]">
              <Saludo />
              <h1 className="text-4xl leading-tight lg:text-5xl">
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
                <FormularioIngreso />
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
            </div>
          </div>
        </section>
      </main>
    </Escena>
  );
}
