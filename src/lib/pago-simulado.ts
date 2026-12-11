/**
 * Pasarela de pago simulada. No llama a ningún servicio: decide con
 * reglas fijas, para que la demostración sea repetible.
 *
 * Tarjetas de prueba (cualquier titular, CVV de 3 dígitos y fecha futura):
 * - 4111 1111 1111 1111 (Visa) y 5555 5555 5555 4444 (Mastercard): aprobadas.
 * - Cualquier número válido que termine en 0002: rechazada por fondos.
 * - Cualquier número válido que termine en 0069: rechazada por el banco.
 *
 * Nunca se guarda el número completo ni el CVV: solo la marca y los
 * últimos cuatro dígitos.
 */

export const TARJETAS_DE_PRUEBA = {
  aprobada: "4111 1111 1111 1111",
  fondos: "4000 0000 0000 0002",
  banco: "4000 0000 0000 0069",
} as const;

export function soloDigitos(texto: string) {
  return texto.replace(/[\s-]/g, "");
}

/** Algoritmo de Luhn: detecta errores al escribir el número. */
export function pasaLuhn(numero: string) {
  if (!/^\d{13,19}$/.test(numero)) return false;
  let suma = 0;
  for (let i = 0; i < numero.length; i++) {
    let d = Number(numero[numero.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    suma += d;
  }
  return suma % 10 === 0;
}

export function marcaDe(numero: string) {
  if (/^4/.test(numero)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(numero)) return "Mastercard";
  if (/^3[47]/.test(numero)) return "American Express";
  if (/^3(0[0-5]|[68])/.test(numero)) return "Diners Club";
  return "Tarjeta";
}

export type DatosTarjeta = {
  numero: string;
  /** «MM/AA» */
  vencimiento: string;
  cvv: string;
};

/** Errores de lo escrito (no es un rechazo del banco: no se intenta cobrar). */
export function erroresDeTarjeta(t: DatosTarjeta, hoy = new Date()) {
  const errores: Partial<Record<keyof DatosTarjeta, string>> = {};
  const numero = soloDigitos(t.numero);
  if (!pasaLuhn(numero)) errores.numero = "Revisa el número de la tarjeta.";
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(t.vencimiento.trim());
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) {
    errores.vencimiento = "Escribe el vencimiento como MM/AA.";
  } else {
    // Vence al terminar ese mes.
    const fin = new Date(2000 + Number(m[2]), Number(m[1]), 1);
    if (fin <= hoy) errores.vencimiento = "La tarjeta está vencida.";
  }
  const largoCvv = marcaDe(numero) === "American Express" ? 4 : 3;
  if (!new RegExp(`^\\d{${largoCvv}}$`).test(t.cvv.trim())) {
    errores.cvv = `El código de seguridad tiene ${largoCvv} dígitos.`;
  }
  return errores;
}

export type Autorizacion =
  | { aprobada: true; marca: string; ultimos4: string }
  | { aprobada: false; marca: string; ultimos4: string; motivo: string };

/** «Envía» la tarjeta a la pasarela. Se llama solo con datos sin errores. */
export function autorizarTarjeta(numeroEscrito: string): Autorizacion {
  const numero = soloDigitos(numeroEscrito);
  const base = { marca: marcaDe(numero), ultimos4: numero.slice(-4) };
  if (numero.endsWith("0002")) {
    return { ...base, aprobada: false, motivo: "Fondos insuficientes." };
  }
  if (numero.endsWith("0069")) {
    return {
      ...base,
      aprobada: false,
      motivo: "El banco no autorizó el pago. Pide otro medio de pago.",
    };
  }
  return { ...base, aprobada: true };
}
