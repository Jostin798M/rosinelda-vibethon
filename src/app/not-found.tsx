import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";

export const metadata = { title: "No encontrada · Rosinelda" };

export default function NoEncontrada() {
  return (
    <Escena>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
        <p className="font-titulo text-[clamp(5rem,18vw,10rem)] leading-none text-fucsia">
          404
        </p>
        <h1 className="text-3xl sm:text-4xl">Este helado se derritió</h1>
        <p className="max-w-sm text-lg text-chocolate-600">
          La página que buscas no existe o cambió de lugar.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="boton-principal">
            Volver al inicio
          </Link>
          <Link href="/carta" className="boton-suave">
            Ver la carta
          </Link>
        </div>
      </main>
    </Escena>
  );
}
