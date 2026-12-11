import Image from "next/image";
import Link from "next/link";
import { Compartido } from "@/components/movimiento/compartido";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR } from "@/components/movimiento/tipos";
import { urlMedio } from "@/lib/medios";

// Portada provisional mientras se construye el sitio (fase 6).
export default function Inicio() {
  return (
    <Escena>
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
        <Compartido nombre="logo-rosinelda">
          <Image
            src={urlMedio("sitio/logo-insignia.png")}
            alt="Rosinelda, heladería, frutería y cafetería desde 1988"
            width={200}
            height={200}
            priority
          />
        </Compartido>
        <div className="entrada">
          <h1 className="max-w-xl text-4xl leading-tight sm:text-5xl">
            El placer de <em className="text-fucsia">saborear</em>
          </h1>
        </div>
        <div className="entrada [--paso:1]">
          <p className="max-w-md text-lg text-chocolate-600">
            Estamos preparando nuestra página. Mientras tanto, te esperamos en
            la Bartolomé García y Teodoro Gómez, en Ibarra.
          </p>
        </div>
        <div className="entrada [--paso:2]">
          <Link
            href="/ingresar"
            transitionTypes={AVANZAR}
            className="rounded-full border border-chocolate/20 px-5 py-2 text-sm text-chocolate-600 transition-colors hover:border-fucsia-700 hover:text-fucsia-700"
          >
            Ingreso del personal
          </Link>
        </div>
      </main>
    </Escena>
  );
}
