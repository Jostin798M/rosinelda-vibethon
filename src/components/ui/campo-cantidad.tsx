"use client";

import { useId, useState, useSyncExternalStore } from "react";
import type { Unidad } from "@/db/esquema";
import type { EstadoAccion } from "@/lib/acciones";
import { claseCampo } from "./formulario";

/**
 * Preferencia «escribir en litros / kilos», recordada en el navegador para
 * cada medida (todos los campos de la misma medida cambian juntos).
 */
const oyentes = new Set<() => void>();
const clave = (u: Unidad) => `rosinelda:unidad-grande:${u}`;
function leer(u: Unidad) {
  try {
    return localStorage.getItem(clave(u)) === "1";
  } catch {
    return false;
  }
}
function guardar(u: Unidad, grande: boolean) {
  try {
    localStorage.setItem(clave(u), grande ? "1" : "0");
  } catch {}
  for (const o of oyentes) o();
}
function suscribir(o: () => void) {
  oyentes.add(o);
  return () => oyentes.delete(o);
}

const NOMBRES: Record<"g" | "ml", [string, string]> = {
  g: ["g", "kg"],
  ml: ["ml", "L"],
};

const numero = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 3 });

/** Lo escrito, en la unidad base (entero), o null si no se entiende. */
export function aBase(texto: string, grande: boolean) {
  const t = texto.trim().replace(/\s/g, "");
  if (t === "") return null;
  if (grande) {
    // 2,5 · 2.5 · 1.250,5
    const limpio = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)
      ? t.replace(/\./g, "").replace(",", ".")
      : t.replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
    return Math.round(Number(limpio) * 1000);
  }
  const entero = t.replace(/\./g, "");
  return /^\d+$/.test(entero) ? Number(entero) : null;
}

/** Un entero en la unidad base, escrito en la unidad elegida. */
function desdeBase(base: number, grande: boolean) {
  return grande ? numero.format(base / 1000) : String(base);
}

/**
 * Campo de cantidad con cambio rápido entre g y kg, o ml y L, para quien
 * no quiere hacer la cuenta. Envía siempre la unidad base (g o ml, entero)
 * en un campo oculto con `nombre`; en unidades, es un campo normal.
 */
export function CampoCantidad({
  etiqueta,
  nombre,
  unidad,
  estado,
  ayuda,
  valorInicial,
  alCambiar,
  placeholder,
  required,
}: {
  etiqueta: string;
  nombre: string;
  unidad: Unidad;
  estado?: EstadoAccion;
  ayuda?: string;
  /** En la unidad base. */
  valorInicial?: string;
  /** Recibe lo que se enviará (unidad base, o lo escrito si no se entiende). */
  alCambiar?: (base: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  const id = useId();
  const conMedida = unidad !== "unidad";
  const grande = useSyncExternalStore(
    suscribir,
    () => conMedida && leer(unidad),
    () => false,
  );
  // Lo escrito y en qué medida se escribió (para convertirlo si cambia).
  const [escrito, setEscrito] = useState(() => ({
    texto: estado?.valores?.[nombre] ?? valorInicial ?? "",
    grande: false,
  }));
  const baseEscrita = aBase(escrito.texto, escrito.grande);
  const texto =
    escrito.grande === grande || baseEscrita === null
      ? escrito.texto
      : desdeBase(baseEscrita, grande);
  const enviar =
    baseEscrita === null ? escrito.texto.trim() : String(baseEscrita);
  const error = estado?.errores?.[nombre];
  const [chica, grandeNombre] = conMedida
    ? NOMBRES[unidad as "g" | "ml"]
    : ["u.", "u."];
  const equivale =
    conMedida && grande && baseEscrita !== null
      ? `= ${numero.format(baseEscrita)} ${chica}`
      : null;
  const nota = error ?? [equivale, ayuda].filter(Boolean).join(" · ");

  return (
    <div className="space-y-1.5">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="block text-sm font-semibold">
          {etiqueta}
        </label>
        {conMedida && (
          // biome-ignore lint/a11y/useSemanticElements: dos botones de alternar, no un formulario aparte
          <div
            role="group"
            aria-label={`Escribir en ${chica} o en ${grandeNombre}`}
            className="flex shrink-0 rounded-full bg-crema-300/60 p-0.5 text-xs font-semibold"
          >
            {[false, true].map((g) => (
              <button
                key={String(g)}
                type="button"
                aria-pressed={grande === g}
                onClick={() => {
                  if (grande === g) return;
                  setEscrito({ texto, grande });
                  guardar(unidad, g);
                }}
                className="rounded-full px-2.5 py-1 text-chocolate-600 transition-colors aria-pressed:bg-papel aria-pressed:text-chocolate aria-pressed:shadow-sm"
              >
                {g ? grandeNombre : chica}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="relative">
        <input
          id={id}
          inputMode={grande ? "decimal" : "numeric"}
          value={texto}
          placeholder={placeholder}
          required={required}
          onChange={(e) => {
            const nuevo = { texto: e.target.value, grande };
            setEscrito(nuevo);
            const b = aBase(nuevo.texto, nuevo.grande);
            alCambiar?.(b === null ? nuevo.texto.trim() : String(b));
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={nota ? `${id}-nota` : undefined}
          className={`${claseCampo} pr-16`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-chocolate-600">
          {grande ? grandeNombre : chica}
        </span>
      </div>
      <input type="hidden" name={nombre} value={enviar} />
      {nota && (
        <p
          id={`${id}-nota`}
          className={`text-sm ${error ? "text-fucsia-700" : "text-chocolate-600"}`}
        >
          {nota}
        </p>
      )}
    </div>
  );
}
