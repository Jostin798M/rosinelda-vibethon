import { z } from "zod";

const esquemaId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

/**
 * Revisa los ids que llegan a una Server Action. Los argumentos enlazados
 * con .bind los controla el navegador: no se confía en que sean números
 * enteros positivos solo porque el tipo dice number.
 */
export function idsValidos(...ids: unknown[]) {
  // null es válido donde la acción lo acepta («crear» en vez de «editar»).
  for (const id of ids) if (id !== null) esquemaId.parse(id);
}
