/**
 * Aviso entre pestañas del mismo navegador: cuando caja cobra o pide una
 * ronda, la pantalla de preparación abierta en otra pestaña se actualiza
 * al instante en vez de esperar su próxima consulta.
 */
export const CANAL_PREPARACION = "rosinelda-preparacion";

export function avisarNuevaOrden() {
  if (typeof BroadcastChannel === "undefined") return;
  const canal = new BroadcastChannel(CANAL_PREPARACION);
  canal.postMessage("nueva");
  canal.close();
}
