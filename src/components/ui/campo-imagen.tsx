"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";

const LADO_MAXIMO = 1600;

/**
 * Reduce la foto en el navegador antes de enviarla: una foto de celular
 * pesa 4–8 MB y en WebP a 1600 px queda en unos cientos de KB. Sube más
 * rápido con datos móviles y no choca con el límite del servidor.
 */
export async function reducir(original: File): Promise<File> {
  const imagen = await createImageBitmap(original);
  const escala = Math.min(
    1,
    LADO_MAXIMO / Math.max(imagen.width, imagen.height),
  );
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext("2d")?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  const comoBlob = (tipo: string) =>
    new Promise<Blob | null>((listo) => lienzo.toBlob(listo, tipo, 0.85));
  // Safari antiguo no sabe crear WebP y devuelve PNG: ahí se usa JPG.
  let blob = await comoBlob("image/webp");
  if (blob?.type !== "image/webp") blob = await comoBlob("image/jpeg");
  if (!blob) return original;
  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `foto.${extension}`, { type: blob.type });
}

export function CampoImagen({
  actual,
  etiqueta = "Foto",
  nombre = "imagen",
  ayuda,
  error,
  pegar = false,
}: {
  actual: string | null;
  /** Acepta una imagen pegada con Ctrl+V en cualquier parte de la página. */
  pegar?: boolean;
  etiqueta?: string;
  /** Nombre del campo en el formulario. */
  nombre?: string;
  ayuda?: string;
  error?: string;
}) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [vista, setVista] = useState<string | null>(null);
  const [quitar, setQuitar] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const mostrada = vista ?? (quitar ? null : actual);

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const elegido = e.target.files?.[0];
    if (elegido) await usar(elegido, e.target);
  }

  // «Copiar imagen» en el navegador y Ctrl+V aquí.
  useEffect(() => {
    if (!pegar) return;
    const alPegar = (e: ClipboardEvent) => {
      const imagen = [...(e.clipboardData?.files ?? [])].find((f) =>
        f.type.startsWith("image/"),
      );
      if (!imagen || !entrada.current) return;
      e.preventDefault();
      void usar(imagen, entrada.current);
    };
    document.addEventListener("paste", alPegar);
    return () => document.removeEventListener("paste", alPegar);
  });

  async function usar(elegido: File, input: HTMLInputElement) {
    setAviso(null);
    setPreparando(true);
    try {
      const reducido = await reducir(elegido);
      const lista = new DataTransfer();
      lista.items.add(reducido);
      input.files = lista.files;
      setVista(URL.createObjectURL(reducido));
    } catch {
      // Formato que el navegador no sabe abrir (p. ej. HEIC en Chrome): se
      // envía tal cual y el servidor explica qué formatos acepta.
      const tal = new DataTransfer();
      tal.items.add(elegido);
      input.files = tal.files;
      setVista(null);
      setAviso("No se pudo ver la foto aquí. Se enviará tal cual.");
    } finally {
      setPreparando(false);
      setQuitar(false);
    }
  }

  function quitarFoto() {
    if (entrada.current) entrada.current.value = "";
    setVista(null);
    setQuitar(true);
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-semibold">{etiqueta}</span>
      <div className="flex items-center gap-4">
        <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-crema-300/60 text-xs text-chocolate-600">
          {mostrada ? (
            <Image
              src={mostrada}
              alt=""
              fill
              sizes="96px"
              unoptimized={mostrada.startsWith("blob:")}
              className="object-cover"
            />
          ) : (
            "Sin foto"
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <label
            htmlFor={id}
            className="cursor-pointer rounded-full border border-chocolate/20 px-4 py-2 text-sm font-semibold transition-colors hover:border-chocolate has-[:focus-visible]:outline-2"
          >
            {preparando
              ? "Preparando…"
              : mostrada
                ? "Cambiar foto"
                : "Elegir foto"}
          </label>
          {mostrada && (
            <button
              type="button"
              onClick={quitarFoto}
              className="rounded-full px-4 py-2 text-sm font-semibold text-chocolate-600 hover:text-fucsia-700"
            >
              Quitar
            </button>
          )}
        </div>
      </div>
      <input
        ref={entrada}
        id={id}
        name={nombre}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={alElegir}
        className="sr-only"
      />
      {quitar && <input type="hidden" name="quitarImagen" value="1" />}
      {(aviso ?? ayuda) && (
        <p className="text-sm text-chocolate-600">{aviso ?? ayuda}</p>
      )}
      {error && <p className="text-sm text-fucsia-700">{error}</p>}
    </div>
  );
}
