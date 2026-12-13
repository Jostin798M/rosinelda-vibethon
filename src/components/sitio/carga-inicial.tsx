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
 * Está oculta por defecto. Solo se ve si el script de abajo, que corre
 * únicamente al cargar la página entera, pone data-carga="mostrando" en
 * <html> (y solo la primera vez de la sesión). Así, al llegar desde
 * /ingresar o desde otra página del sitio sin recargar, ni aparece; y
 * sin JavaScript tampoco. La quita este mismo componente al hidratar, y
 * el script tiene un seguro: a los 8 s la quita igual.
 */
const antes = `(function(){var h=document.documentElement;try{if(sessionStorage.getItem("sitio-visto"))return}catch(e){}h.dataset.carga="mostrando";setTimeout(function(){if(h.dataset.carga==="mostrando")h.dataset.carga="lista"},8000)})()`;

export function CargaInicial() {
  return (
    <>
      <QuitaCarga />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: código fijo escrito aquí, sin datos de nadie. */}
      <script dangerouslySetInnerHTML={{ __html: antes }} />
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
