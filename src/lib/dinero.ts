/**
 * Todo el dinero de la aplicación pasa por aquí.
 *
 * Reglas:
 * - Los montos son centavos enteros (350 = USD 3,50). Nunca decimales:
 *   0.1 + 0.2 no da 0.3 en JavaScript, y un centavo perdido en caja es
 *   un error real.
 * - Los porcentajes van en puntos básicos (1500 = 15 %), también enteros.
 * - Redondeo «mitad hacia arriba» al centavo, el habitual en facturación.
 */

export class ErrorDinero extends Error {
  override name = "ErrorDinero";
}

/** 100 % expresado en puntos básicos. */
export const CIEN_POR_CIENTO_BP = 10_000;

function exigirEnteroNoNegativo(valor: number, nombre: string) {
  if (!Number.isSafeInteger(valor) || valor < 0) {
    throw new ErrorDinero(
      `${nombre} debe ser un entero no negativo (llegó ${valor}).`,
    );
  }
}

/** Divide y redondea al entero más cercano; los empates (x,5) suben. */
export function dividirRedondeando(dividendo: number, divisor: number) {
  exigirEnteroNoNegativo(dividendo, "El dividendo");
  if (!Number.isSafeInteger(divisor) || divisor <= 0) {
    throw new ErrorDinero("El divisor debe ser un entero positivo.");
  }
  return Math.floor((dividendo * 2 + divisor) / (divisor * 2));
}

/** Aplica un porcentaje en puntos básicos a un monto en centavos. */
export function porcentajeDe(centavos: number, bp: number) {
  exigirEnteroNoNegativo(centavos, "El monto");
  exigirEnteroNoNegativo(bp, "El porcentaje");
  return dividirRedondeando(centavos * bp, CIEN_POR_CIENTO_BP);
}

export type Linea = { precioUnitarioCentavos: number; cantidad: number };

export type Descuento =
  | { tipo: "porcentaje"; bp: number }
  | { tipo: "monto"; centavos: number };

export type Totales = {
  subtotalCentavos: number;
  descuentoCentavos: number;
  /** Subtotal menos descuento: sobre esto se calcula el IVA. */
  baseImponibleCentavos: number;
  ivaBp: number;
  ivaCentavos: number;
  totalCentavos: number;
};

export function totalDeLinea({ precioUnitarioCentavos, cantidad }: Linea) {
  exigirEnteroNoNegativo(precioUnitarioCentavos, "El precio");
  if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
    throw new ErrorDinero(
      `La cantidad debe ser un entero mayor a cero (llegó ${cantidad}).`,
    );
  }
  return precioUnitarioCentavos * cantidad;
}

/**
 * Calcula los totales de un pedido. Es la misma función para el punto de
 * venta (lo que ve el cajero) y para el servidor (lo que se guarda), así
 * que lo mostrado y lo cobrado no pueden diferir.
 */
export function calcularTotales(
  lineas: readonly Linea[],
  ivaBp: number,
  descuento: Descuento | null = null,
): Totales {
  exigirEnteroNoNegativo(ivaBp, "El IVA");
  if (ivaBp > CIEN_POR_CIENTO_BP)
    throw new ErrorDinero("El IVA no puede superar el 100 %.");

  const subtotalCentavos = lineas.reduce(
    (suma, l) => suma + totalDeLinea(l),
    0,
  );

  let descuentoCentavos = 0;
  if (descuento?.tipo === "porcentaje") {
    if (descuento.bp > CIEN_POR_CIENTO_BP) {
      throw new ErrorDinero("El descuento no puede superar el 100 %.");
    }
    descuentoCentavos = porcentajeDe(subtotalCentavos, descuento.bp);
  } else if (descuento?.tipo === "monto") {
    exigirEnteroNoNegativo(descuento.centavos, "El descuento");
    if (descuento.centavos > subtotalCentavos) {
      throw new ErrorDinero("El descuento no puede ser mayor que el subtotal.");
    }
    descuentoCentavos = descuento.centavos;
  }

  const baseImponibleCentavos = subtotalCentavos - descuentoCentavos;
  const ivaCentavos = porcentajeDe(baseImponibleCentavos, ivaBp);

  return {
    subtotalCentavos,
    descuentoCentavos,
    baseImponibleCentavos,
    ivaBp,
    ivaCentavos,
    totalCentavos: baseImponibleCentavos + ivaCentavos,
  };
}

/** Vuelto de un pago en efectivo. Falla si el cliente entregó menos del total. */
export function calcularVuelto(
  totalCentavos: number,
  recibidoCentavos: number,
) {
  exigirEnteroNoNegativo(totalCentavos, "El total");
  exigirEnteroNoNegativo(recibidoCentavos, "El monto recibido");
  if (recibidoCentavos < totalCentavos) {
    throw new ErrorDinero(
      `Faltan ${formatearDolares(totalCentavos - recibidoCentavos)} para completar el pago.`,
    );
  }
  return recibidoCentavos - totalCentavos;
}

/**
 * Convierte lo que escribe una persona («3,50», «3.5», «$ 12») a centavos,
 * sin pasar por números decimales. Acepta coma o punto como separador.
 */
export function aCentavos(texto: string) {
  const limpio = texto.trim().replace(/^\$\s*/, "");
  const coincide = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(limpio);
  if (!coincide) throw new ErrorDinero(`«${texto}» no es un monto válido.`);
  const [, enteros, decimales = ""] = coincide;
  return Number(enteros) * 100 + Number(decimales.padEnd(2, "0"));
}

const formatoDolares = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

/** 350 → «$3,50» (formato de Ecuador). */
export function formatearDolares(centavos: number) {
  if (!Number.isSafeInteger(centavos)) throw new ErrorDinero("Monto inválido.");
  return formatoDolares.format(centavos / 100);
}

/** 1500 → «15 %», 1250 → «12,5 %». */
export function formatearPorcentaje(bp: number) {
  const valor = (bp / 100).toLocaleString("es-EC", {
    maximumFractionDigits: 2,
  });
  return `${valor} %`;
}

/** 15 → 1500. Para formularios donde se escribe el porcentaje. */
export function porcentajeABp(texto: string) {
  const coincide = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(
    texto.trim().replace(/\s*%$/, ""),
  );
  if (!coincide)
    throw new ErrorDinero(`«${texto}» no es un porcentaje válido.`);
  const [, enteros, decimales = ""] = coincide;
  const bp = Number(enteros) * 100 + Number(decimales.padEnd(2, "0"));
  if (bp > CIEN_POR_CIENTO_BP)
    throw new ErrorDinero("El porcentaje no puede superar el 100 %.");
  return bp;
}
