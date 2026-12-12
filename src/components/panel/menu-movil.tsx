"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { Avatar } from "@/components/usuarios/avatar";
import { BotonSalir } from "./boton-salir";
import { IconoSeccion, type NombreIcono } from "./iconos";

type Enlace = { href: string; titulo: string; icono: NombreIcono };

function estaActiva(href: string, ruta: string) {
  return href === "/panel" ? ruta === href : ruta.startsWith(href);
}

/**
 * Menú lateral del celular. Un cajón chocolate entra desde la izquierda
 * con su borde derecho ondulado (chocolate que chorrea), las secciones
 * aparecen una tras otra y el fondo se oscurece. Es un <dialog>: el foco
 * queda adentro y se cierra con Esc, tocando afuera o al elegir sección.
 */
export function MenuMovil({
  enlaces,
  nombre,
  rol,
  avatar,
  logo,
}: {
  enlaces: Enlace[];
  nombre: string;
  rol: string;
  avatar: string | null | undefined;
  logo: string;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [cerrando, setCerrando] = useState(false);
  const ruta = usePathname();
  const router = useRouter();
  const actual = enlaces.findIndex(({ href }) => estaActiva(href, ruta));

  const cerrar = () => {
    const d = dialogo.current;
    if (!d?.open) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.close();
      return;
    }
    // Primero la animación de salida, luego se cierra de verdad.
    setCerrando(true);
  };

  // Red de seguridad: si la animación de salida no termina (por ejemplo,
  // porque Next ya escondió esta pantalla), se cierra igual. Un diálogo
  // modal que se queda abierto deja inerte todo lo demás.
  useEffect(() => {
    if (!cerrando) return;
    const t = setTimeout(() => {
      setCerrando(false);
      dialogo.current?.close();
    }, 600);
    return () => clearTimeout(t);
  }, [cerrando]);

  // Al elegir una sección, primero se guarda el menú y recién después se
  // cambia de página. Si se navegara a la vez, la página nueva entraría
  // (con su transición) por encima del menú que todavía se está cerrando.
  const ir = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    tipos: string[],
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    cerrar();
    if (href === ruta) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(
      () => router.push(href, { transitionTypes: tipos }),
      quieto ? 0 : 290,
    );
  };

  // Si el panel se desmonta o Next lo guarda oculto (al cerrar sesión, al
  // ir al login), el menú se cierra en el acto.
  useEffect(() => {
    const d = dialogo.current;
    return () => {
      d?.close();
      document.documentElement.classList.remove("menu-abierto");
    };
  }, []);

  // Al cambiar de página, el menú se guarda.
  // biome-ignore lint/correctness/useExhaustiveDependencies: debe correr cada vez que cambia la ruta.
  useEffect(() => {
    cerrar();
  }, [ruta]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialogo.current?.showModal();
          document.documentElement.classList.add("menu-abierto");
        }}
        aria-haspopup="dialog"
        className="flex h-10 items-center gap-2.5 rounded-full bg-white/10 pr-4 pl-3 text-sm font-semibold text-leche active:scale-95"
      >
        <span aria-hidden className="flex w-4 flex-col gap-[3px]">
          <span className="h-0.5 rounded-full bg-current" />
          <span className="h-0.5 w-3 rounded-full bg-current" />
          <span className="h-0.5 rounded-full bg-current" />
        </span>
        Menú
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: el teclado ya lo cierra con Esc (onCancel); el clic es solo para tocar el fondo. */}
      <dialog
        ref={dialogo}
        aria-label="Menú"
        onClose={() =>
          document.documentElement.classList.remove("menu-abierto")
        }
        onCancel={(e) => {
          e.preventDefault();
          cerrar();
        }}
        onClick={(e) => {
          // Tocar el fondo oscuro (fuera del cajón) lo cierra.
          if (e.target === e.currentTarget) cerrar();
        }}
        onAnimationEnd={(e) => {
          if (cerrando && e.target === e.currentTarget) {
            setCerrando(false);
            dialogo.current?.close();
          }
        }}
        data-cerrando={cerrando || undefined}
        className="cajon m-0 h-dvh max-h-dvh w-[min(20rem,86vw)] max-w-none bg-transparent p-0 text-leche"
      >
        <div className="cajon-papel flex h-full flex-col gap-6 py-6 pr-8 pl-5">
          <div className="flex items-center justify-between">
            <p className="font-titulo text-2xl">Rosinelda</p>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar menú"
              className="grid size-10 place-items-center rounded-full bg-white/10 text-xl active:scale-90"
            >
              ×
            </button>
          </div>
          {/* Si no caben todas (pantallas bajas), solo la lista se desliza:
              el encabezado y la sesión quedan siempre a la vista. */}
          <nav
            aria-label="Secciones del panel"
            className="cajon-lista -mx-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-6"
          >
            <ul className="space-y-1">
              {enlaces.map(({ href, titulo, icono }, i) => (
                <li
                  key={href}
                  className="cajon-item"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <Link
                    href={href}
                    transitionTypes={i < actual ? VOLVER : AVANZAR}
                    onClick={(e) => ir(e, href, i < actual ? VOLVER : AVANZAR)}
                    aria-current={i === actual ? "page" : undefined}
                    className="cajon-enlace flex items-center gap-4 rounded-2xl px-4 py-3.5 font-titulo text-2xl leading-tight text-leche/75 aria-[current=page]:bg-leche aria-[current=page]:text-cacao"
                  >
                    <IconoSeccion nombre={icono} className="size-6 shrink-0" />
                    <span className="min-w-0 flex-1">{titulo}</span>
                    <Flecha className="text-base opacity-50" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div
            className="cajon-item shrink-0 space-y-4 border-t border-white/10 pt-4"
            style={{ "--i": enlaces.length } as React.CSSProperties}
          >
            <div className="flex items-center gap-3">
              <Avatar
                avatar={avatar}
                nombre={nombre}
                className="size-11 text-base"
              />
              <div className="min-w-0">
                <p className="truncate font-semibold">{nombre}</p>
                <p className="text-sm text-leche/60">{rol}</p>
              </div>
            </div>
            <BotonSalir logo={logo} nombre={nombre} />
          </div>
        </div>
      </dialog>
    </>
  );
}
