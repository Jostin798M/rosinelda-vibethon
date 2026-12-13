import Image from "next/image";
import { urlMedio } from "@/lib/medios";
import { Goteo } from "./goteo";

/**
 * Pantalla de carga de la primera visita: fucsia, con el logo que rebota
 * y tres gotas que caen. Se queda hasta que el navegador termina de
 * cargar la página (fotos, fuentes, scripts), con un mínimo de 1 s para
 * que no parpadee y un máximo de 5 s para no hacer esperar de más en un
 * celular lento. Luego sube como un telón que gotea.
 *
 * Solo una vez por sesión (sessionStorage). Todo se decide con
 * data-carga en <html>, que React no toca al hidratar: «saltar» la
 * oculta antes de pintarse, «saliendo» la anima y «lista» la quita.
 * Sin JavaScript no se muestra (ver <noscript>).
 */
const antes = `(function(){try{if(sessionStorage.getItem("sitio-visto"))document.documentElement.dataset.carga="saltar"}catch(e){}})()`;

const despues = `(function(){var h=document.documentElement;if(h.dataset.carga==="saltar")return;var t0=Date.now(),hecho=false;function fin(){if(hecho)return;hecho=true;var espera=Math.max(0,1000-(Date.now()-t0));setTimeout(function(){h.dataset.carga="saliendo";try{sessionStorage.setItem("sitio-visto","1")}catch(e){}setTimeout(function(){h.dataset.carga="lista"},950)},espera)}if(document.readyState==="complete")fin();else addEventListener("load",fin);setTimeout(fin,5000)})()`;

export function CargaInicial() {
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: código fijo escrito aquí, sin datos de nadie. */}
      <script dangerouslySetInnerHTML={{ __html: antes }} />
      <noscript>
        <style>{".carga-sitio{display:none}"}</style>
      </noscript>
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
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: código fijo escrito aquí, sin datos de nadie. */}
      <script dangerouslySetInnerHTML={{ __html: despues }} />
    </>
  );
}
