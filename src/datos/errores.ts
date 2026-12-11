/**
 * Error de una regla del negocio, con un mensaje pensado para mostrarse
 * tal cual en pantalla («No hay suficiente leche»). Los demás errores son
 * fallas inesperadas y se muestran con un mensaje genérico.
 */
export class ErrorDeNegocio extends Error {
  override name = "ErrorDeNegocio";
}

/** La base rechazó un valor repetido en una columna UNIQUE. */
export function esValorRepetido(error: unknown): boolean {
  let actual: unknown = error;
  for (let i = 0; i < 5 && actual; i++) {
    if (
      String((actual as Error).message ?? actual).includes(
        "UNIQUE constraint failed",
      )
    ) {
      return true;
    }
    actual = (actual as { cause?: unknown }).cause;
  }
  return false;
}
