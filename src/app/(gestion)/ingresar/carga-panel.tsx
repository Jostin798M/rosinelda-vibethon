"use client";

import Image from "next/image";
import { AnilloTexto } from "./anillo";
import { saludoDeLaHora } from "./bienvenida";

/**
 * Pantalla al tocar «Entrar» con la contraseña correcta: el chocolate sube
 * y cubre todo, y en el centro aparece el logo con su anillo girando, el
 * saludo con el nombre y la fecha. Se queda mientras el panel carga;
 * cuando está listo, el panel entra en su lugar.
 */
export function CargaPanel({ logo, nombre }: { logo: string; nombre: string }) {
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString("es-EC", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    // biome-ignore lint/a11y/useSemanticElements: es una capa a pantalla completa con bloques adentro; <output> es para contenido en línea.
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[60] overflow-hidden"
    >
      <div className="absolute inset-0 animate-[subir-chocolate_750ms_var(--ease-suave)_both] bg-cacao">
        <span
          aria-hidden="true"
          className="ola-chocolate absolute inset-x-0 -top-[18px] h-[19px] bg-cacao"
        />
      </div>

      <div className="relative flex h-full animate-[aparecer_500ms_var(--ease-suave)_350ms_both] flex-col items-center justify-center px-6 text-leche">
        <div className="relative size-36 sm:size-48">
          <AnilloTexto className="text-leche/55" />
          <Image
            src={logo}
            alt=""
            fill
            quality={90}
            sizes="12rem"
            className="animate-[logo-llega_900ms_var(--ease-rebote)_350ms_both] rounded-full object-cover shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)]"
          />
        </div>
        <p className="mt-16 text-center font-titulo text-4xl sm:text-5xl">
          {saludoDeLaHora(ahora.getHours())},{" "}
          <em className="text-fucsia">{nombre}</em>
        </p>
        <p className="mt-2 text-leche/60 first-letter:uppercase">{fecha}</p>
        <p className="mt-10 flex items-center gap-2 text-sm text-leche/50">
          Abriendo tu panel
          <span aria-hidden="true" className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-1.5 animate-[punto_1.1s_ease-in-out_infinite] rounded-full bg-current"
                style={{ animationDelay: `${i * 160}ms` }}
              />
            ))}
          </span>
        </p>
      </div>
    </div>
  );
}
