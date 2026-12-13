"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { NumerosDeLlamado } from "@/datos/preparacion";

const CADA_CUANTO = 3000;

/**
 * Dos columnas grandes, para leer de lejos: «Preparando» y «Listo, pasa a
 * retirar». Un número nuevo en «Listo» se resalta unos segundos y suena un
 * timbre corto (si el navegador lo permite).
 */
export function Pantalla({
  inicial,
  logo,
}: {
  inicial: NumerosDeLlamado;
  logo: string;
}) {
  const [datos, setDatos] = useState(inicial);
  const [nuevos, setNuevos] = useState<number[]>([]);
  const vistos = useRef(new Set(inicial.listos));

  useEffect(() => {
    let vivo = true;
    async function pedir() {
      try {
        const r = await fetch("/api/llamados", { cache: "no-store" });
        if (!r.ok || !vivo) return;
        const d: NumerosDeLlamado = await r.json();
        const llegaron = d.listos.filter((n) => !vistos.current.has(n));
        vistos.current = new Set(d.listos);
        setDatos(d);
        if (llegaron.length) {
          setNuevos(llegaron);
          timbre();
          setTimeout(() => setNuevos([]), 8000);
        }
      } catch {
        // Sin conexión: se reintenta en la próxima vuelta.
      }
    }
    const reloj = setInterval(pedir, CADA_CUANTO);
    return () => {
      vivo = false;
      clearInterval(reloj);
    };
  }, []);

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-cacao text-leche">
      <header className="flex items-center gap-4 bg-fucsia-700 px-8 py-5">
        <Image
          src={logo}
          alt=""
          width={64}
          height={64}
          className="rounded-full ring-2 ring-leche/80"
        />
        <h1 className="font-titulo text-4xl">Rosinelda</h1>
        <p className="ml-auto text-lg text-white/85">
          Busca tu número en la factura
        </p>
      </header>
      <div className="grid md:grid-cols-[1fr_1.3fr]">
        <section aria-labelledby="preparando" className="p-8">
          <h2
            id="preparando"
            className="font-sans text-2xl font-semibold text-leche/80"
          >
            Preparando
          </h2>
          <ul
            className="mt-6 flex flex-wrap gap-x-10 gap-y-4"
            aria-live="polite"
          >
            {datos.preparando.map((n) => (
              <li
                key={n}
                className="font-titulo text-6xl text-leche/85 tabular-nums"
              >
                {n}
              </li>
            ))}
          </ul>
        </section>
        <section
          aria-labelledby="listos"
          className="border-leche/10 bg-leche/[0.04] p-8 md:border-l"
        >
          <h2
            id="listos"
            className="font-sans text-2xl font-semibold text-amarillo"
          >
            Listo, pasa a retirar
          </h2>
          <ul className="mt-6 flex flex-wrap gap-5" aria-live="assertive">
            {datos.listos.map((n) => (
              <li
                key={n}
                className={`grid min-w-36 place-items-center rounded-3xl px-6 py-3 font-titulo text-8xl tabular-nums ${nuevos.includes(n) ? "animate-pulse bg-amarillo text-cacao motion-reduce:animate-none" : "bg-leche text-cacao"}`}
              >
                {n}
              </li>
            ))}
          </ul>
          {datos.listos.length === 0 && (
            <p className="mt-6 text-xl text-leche/60">
              Aquí aparece tu número cuando esté listo.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

/** Dos notas cortas. Los navegadores lo bloquean hasta que alguien toca la pantalla. */
function timbre() {
  try {
    const ctx = new AudioContext();
    for (const [i, f] of [880, 660].entries()) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.25);
      g.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + i * 0.25 + 0.4,
      );
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.25);
      o.stop(ctx.currentTime + i * 0.25 + 0.4);
    }
  } catch {}
}
