import Image from "next/image";
import { urlMedio } from "@/lib/medios";
import { Sello } from "./sello";

type Foto = { src: string; nombre: string };

/**
 * «Un poco de nosotros»: lo que sabemos del local (investigación y
 * materiales de la marca), sin inventar historia. Las cifras son reales:
 * los años se cuentan desde 1988 y los productos salen de la carta.
 * Las fotos, como polaroids sobre la mesa, se abren al pasar el mouse.
 */
export function Nosotros({
  fotos,
  anios,
  productos,
}: {
  fotos: Foto[];
  anios: number;
  productos: number;
}) {
  const giros = [
    "-translate-x-[16%] -rotate-6 group-hover:-translate-x-[40%] group-hover:-rotate-12",
    "rotate-3 z-10 group-hover:-translate-y-4 group-hover:rotate-0",
    "translate-x-[16%] rotate-6 group-hover:translate-x-[40%] group-hover:rotate-12",
  ];
  const pilares = [
    {
      fruta: "fresa",
      titulo: "Fruta de verdad",
      texto: "La escogemos a mano y no usamos saborizantes.",
    },
    {
      fruta: "cereza",
      titulo: "Copas generosas",
      texto: "De las que casi no caben en la mesa (ni en la foto).",
    },
    {
      fruta: "kiwi",
      titulo: "Para quedarse",
      texto: "Heladería, frutería y cafetería: aquí uno se sienta sin apuro.",
    },
  ];

  return (
    <section
      id="nosotros"
      className="mx-auto max-w-6xl scroll-mt-16 px-5 pt-6 pb-20"
    >
      <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">
        {/* Polaroids */}
        <div className="group relative mx-auto aspect-[5/4] w-full max-w-lg">
          {fotos.slice(0, 3).map((f, i) => (
            <figure
              key={f.src}
              className={`absolute inset-x-[18%] top-[6%] bg-white p-3 pb-12 shadow-[0_20px_40px_-20px_rgb(61_28_12/0.55)] transition-[translate,rotate] duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)] ${giros[i]}`}
            >
              <div className="relative aspect-square overflow-hidden bg-crema-200">
                <Image
                  src={f.src}
                  alt={f.nombre}
                  fill
                  sizes="(min-width: 1024px) 26vw, 60vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="absolute inset-x-0 bottom-3 text-center font-titulo text-lg text-cacao italic">
                {f.nombre}
              </figcaption>
            </figure>
          ))}
          <Sello
            id="sello-nosotros"
            texto="Yacucalle · Ibarra · Ecuador · "
            className="absolute -right-2 -bottom-6 z-20 size-32 rounded-full bg-fucsia-fondo text-leche shadow-lg"
          >
            <span className="font-titulo text-2xl font-black">1988</span>
          </Sello>
        </div>

        {/* Texto */}
        <div>
          <p className="font-semibold tracking-[0.2em] text-fucsia-texto uppercase">
            Un poco de nosotros
          </p>
          <h2 className="mt-3 text-[clamp(2.6rem,5.5vw,4.4rem)] leading-[0.92] font-black [font-variation-settings:'SOFT'_100,'WONK'_1]">
            La esquina dulce de <em className="text-fucsia">Yacucalle</em>
          </h2>
          <p className="mt-6 text-xl text-chocolate-700">
            Desde 1988 servimos helados, copas y fruta en la Bartolomé García y
            la Teodoro Gómez. Somos heladería, frutería y cafetería a la vez: un
            lugar para sentarse, conversar y compartir.
          </p>
          <p className="mt-4 text-lg text-chocolate-600">
            Lo nuestro es sencillo y lo hacemos con cariño: fruta fresca,
            porciones que llenan y el mismo sabor de siempre.
          </p>

          <dl className="mt-8 flex flex-wrap gap-4">
            {[
              {
                cifra: String(anios),
                texto: "años en el barrio",
                giro: "-rotate-3",
                fondo: "bg-amarillo",
              },
              {
                cifra: String(productos),
                texto: "cosas ricas en la carta",
                giro: "rotate-2",
                fondo: "bg-[#fbd0dc]",
              },
              {
                cifra: "100 %",
                texto: "fruta natural",
                giro: "-rotate-1",
                fondo: "bg-[#d4ecc4]",
              },
            ].map((c) => (
              <div
                key={c.texto}
                className={`${c.giro} ${c.fondo} rounded-[1.6rem] px-5 py-3 text-cacao shadow-[0_10px_0_-3px_rgb(61_28_12/0.14)] transition-[rotate] duration-300 hover:rotate-0`}
              >
                <dt className="sr-only">{c.texto}</dt>
                <dd>
                  <span className="block font-titulo text-4xl leading-none font-black">
                    {c.cifra}
                  </span>
                  <span className="text-sm font-bold">{c.texto}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Lo que nos importa */}
      <ul className="mt-16 grid gap-6 sm:grid-cols-3">
        {pilares.map((p) => (
          <li
            key={p.titulo}
            className="group/pilar relative rounded-[2rem] bg-papel p-6 pt-8 pr-24 shadow-[0_18px_32px_-22px_rgb(61_28_12/0.45),0_0_0_1px_rgb(61_28_12/0.06)]"
          >
            <Image
              src={urlMedio(`sitio/${p.fruta}.webp`)}
              alt=""
              width={120}
              height={120}
              className="absolute -top-6 right-4 h-auto w-16 drop-shadow-[0_10px_10px_rgb(61_28_12/0.3)] transition-[rotate,translate] duration-500 ease-[cubic-bezier(0.3,1.6,0.5,1)] group-hover/pilar:-translate-y-2 group-hover/pilar:rotate-12"
            />
            <h3 className="text-2xl font-black">{p.titulo}</h3>
            <p className="mt-2 text-chocolate-600">{p.texto}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
