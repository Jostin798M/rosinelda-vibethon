/**
 * Datáfono simulado. La tarjeta del cliente nunca pasa por la app: se
 * inserta o se acerca al datáfono (como uno de Datafast) y la app solo
 * recibe el resultado. Aquí no se escribe ni se guarda ningún dato de la
 * tarjeta: solo el código de autorización.
 *
 * No llama a ningún servicio. Para poder mostrar un rechazo en la
 * demostración, quien cobra elige qué «responde» el banco.
 */

export const RESULTADOS_DATAFONO = ["aprobada", "fondos", "banco"] as const;
export type ResultadoDatafono = (typeof RESULTADOS_DATAFONO)[number];

export const NOMBRE_RESULTADO: Record<ResultadoDatafono, string> = {
  aprobada: "Aprobada",
  fondos: "Sin fondos",
  banco: "Banco la rechaza",
};

export type Autorizacion =
  | { aprobada: true; codigo: string }
  | { aprobada: false; motivo: string };

/** «Envía» el cobro al datáfono y devuelve lo que respondió el banco. */
export function autorizarEnDatafono(
  resultado: ResultadoDatafono,
  azar: () => number = Math.random,
): Autorizacion {
  if (resultado === "fondos") {
    return { aprobada: false, motivo: "Fondos insuficientes." };
  }
  if (resultado === "banco") {
    return {
      aprobada: false,
      motivo: "El banco no autorizó el pago. Pide otro medio de pago.",
    };
  }
  // Código de autorización de 6 dígitos, como el del voucher.
  const codigo = String(Math.floor(azar() * 1_000_000)).padStart(6, "0");
  return { aprobada: true, codigo };
}
