import Image from "next/image";
import { urlMedio } from "@/lib/medios";
import { Goteo } from "./goteo";
import { QuitaCarga } from "./quita-carga";

/**
 * Pantalla de carga de la primera visita: fucsia, con el logo que rebota
 * y tres gotas que caen. Se queda hasta que el navegador termina de
 * cargar la página (fotos, fuentes, scripts), con un mínimo de 1 s para
 * que no parpadee y un máximo de 5 s para no hacer esperar de más en un
 * celular lento. Luego sube como un telón que gotea.
 *
 * Está oculta por defecto: la muestra ScriptCarga (en el <head>) al
 * cargar la página entera, y la quita QuitaCarga al hidratar. Al llegar
 * sin recargar (desde /ingresar o entre páginas del sitio) no aparece.
 */
export function CargaInicial() {
  return (
    <>
      <QuitaCarga />
      <div
        aria-hidden="true"
        className="carga-sitio fixed inset-x-0 top-0 z-[100] h-dvh bg-fucsia-fondo text-leche"
      >
        <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
          <Image
            src={urlMedio("sitio/logo-insignia.png")}
            alt=""
            width={132}
            height={132}
            priority
            className="carga-logo rounded-full ring-4 ring-leche/80"
          />
          <p className="font-titulo text-5xl font-black [font-variation-settings:'SOFT'_100]">
            Rosinelda
          </p>
          <p className="font-titulo text-xl text-amarillo italic">
            El placer de saborear
          </p>
          <div className="mt-2 flex gap-3">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="carga-gota block size-3.5 rounded-full bg-leche"
                style={{ animationDelay: `${i * 160}ms` }}
              />
            ))}
          </div>
        </div>
        <Goteo
          variante={11}
          color="var(--color-fucsia-fondo)"
          className="absolute inset-x-0 top-[calc(100%-1px)]"
        />
      </div>
    </>
  );
}
