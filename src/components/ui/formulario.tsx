"use client";
/**
 * Piezas de formulario del panel. Pensadas para la caja: campos de 48 px
 * de alto, etiquetas siempre visibles y errores junto al campo.
 */
import { type ReactNode, useId } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoAccion } from "@/lib/acciones";
import { SelectorFecha } from "./selector-fecha";

export const claseCampo =
  "h-12 w-full rounded-xl border border-chocolate/20 bg-papel px-4 text-base outline-none transition-colors focus:border-fucsia-700 focus:ring-2 focus:ring-fucsia/20 aria-[invalid=true]:border-fucsia-700 disabled:bg-crema-200 disabled:text-chocolate-600";

type PropsCampo = {
  etiqueta: string;
  nombre: string;
  estado?: EstadoAccion;
  ayuda?: ReactNode;
  /** Texto pegado al final del campo (unidad, símbolo). */
  sufijo?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">;

/** Campo de texto con etiqueta, ayuda y error. Recupera lo escrito si el envío falla. */
export function Campo({
  etiqueta,
  nombre,
  estado,
  ayuda,
  sufijo,
  className,
  defaultValue,
  ...resto
}: PropsCampo) {
  const id = useId();
  const error = estado?.errores?.[nombre];
  const valor = estado?.valores?.[nombre] ?? defaultValue;
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {etiqueta}
      </label>
      <div className="relative">
        <input
          id={id}
          name={nombre}
          // Un campo controlado (con value) no lleva defaultValue.
          defaultValue={resto.value === undefined ? valor : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? `${id}-nota` : undefined}
          className={`${claseCampo} ${sufijo ? "pr-16" : ""}`}
          {...resto}
        />
        {sufijo && (
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-chocolate-600">
            {sufijo}
          </span>
        )}
      </div>
      {(error || ayuda) && (
        <p
          id={`${id}-nota`}
          className={`text-sm ${error ? "text-fucsia-700" : "text-chocolate-600"}`}
        >
          {error ?? ayuda}
        </p>
      )}
    </div>
  );
}

/**
 * Interruptor de sí/no. Es un checkbox real (accesible con teclado y
 * lectores de pantalla) con una pista dibujada al lado. Envía «on».
 */
export function Interruptor({
  etiqueta,
  nombre,
  defaultChecked,
  ayuda,
}: {
  etiqueta: string;
  nombre: string;
  defaultChecked?: boolean;
  ayuda?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-1">
      <span>
        <span className="block text-sm font-semibold">{etiqueta}</span>
        {ayuda && (
          <span className="block text-sm text-chocolate-600">{ayuda}</span>
        )}
      </span>
      <input
        name={nombre}
        type="checkbox"
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full bg-chocolate/20 transition-colors peer-checked:bg-verde peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fucsia-700 peer-checked:[&>span]:translate-x-5"
      >
        <span className="absolute top-1 left-1 size-5 rounded-full bg-papel shadow transition-transform duration-200" />
      </span>
    </label>
  );
}

/** Botón de envío que se desactiva y avisa mientras guarda. */
export function BotonGuardar({
  children = "Guardar",
  enviando = "Guardando…",
}: {
  children?: ReactNode;
  enviando?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-12 rounded-full bg-fucsia-700 px-8 font-semibold text-white transition-[transform,background-color] hover:bg-fucsia active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? enviando : children}
    </button>
  );
}

/** Aviso del resultado: verde si salió bien, fucsia si no. Se anuncia a lectores de pantalla. */
export function Aviso({ estado }: { estado: EstadoAccion }) {
  if (!estado.mensaje) return null;
  return (
    <p
      key={estado.vez}
      role={estado.ok ? "status" : "alert"}
      className={`animate-[aparecer_0.35s_var(--ease-suave)] rounded-xl px-4 py-3 text-sm ${
        estado.ok ? "bg-verde/10 text-verde" : "bg-fucsia-50 text-fucsia-700"
      }`}
    >
      {estado.mensaje}
    </p>
  );
}

/** Grupo de campos con título, para formularios largos. */
export function Seccion({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="grid gap-5 border-t border-chocolate/10 pt-6 first-of-type:border-t-0 first-of-type:pt-0 md:grid-cols-[14rem_1fr] md:gap-8">
      <legend className="contents">
        <span className="block">
          <span className="block font-titulo text-xl">{titulo}</span>
          {descripcion && (
            <span className="mt-1 block text-sm text-chocolate-600">
              {descripcion}
            </span>
          )}
        </span>
      </legend>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/**
 * Fecha dentro de un formulario, con el mismo calendario de la app (el de
 * Cierres de caja) en vez del selector del navegador. Envía «AAAA-MM-DD»
 * en un campo oculto con su nombre.
 */
export function CampoFecha({
  etiqueta,
  nombre,
  estado,
  valor,
  alCambiar,
  min,
  max,
  ayuda,
  placeholder = "Sin fecha",
}: {
  etiqueta: string;
  nombre: string;
  estado?: EstadoAccion;
  valor: string;
  alCambiar: (valor: string) => void;
  min?: string;
  max?: string;
  ayuda?: string;
  placeholder?: string;
}) {
  const error = estado?.errores?.[nombre];
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-semibold">{etiqueta}</span>
      <SelectorFecha
        etiqueta={etiqueta}
        valor={valor}
        alCambiar={alCambiar}
        min={min}
        max={max}
        placeholder={placeholder}
      />
      <input type="hidden" name={nombre} value={valor} />
      {(error || ayuda) && (
        <p
          className={`text-sm ${error ? "text-fucsia-700" : "text-chocolate-600"}`}
        >
          {error ?? ayuda}
        </p>
      )}
    </div>
  );
}
