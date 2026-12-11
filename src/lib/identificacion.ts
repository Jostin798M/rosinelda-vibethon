/**
 * Validación de cédula y RUC de Ecuador, para la factura.
 *
 * Cédula: 10 dígitos. Los dos primeros son la provincia (01–24, o 30 para
 * ecuatorianos registrados en el exterior), el tercero es menor que 6 y
 * el último es un dígito verificador (módulo 10).
 *
 * RUC: 13 dígitos que terminan en el número de establecimiento (001 o
 * más). Para personas naturales, los 10 primeros son su cédula. Las
 * sociedades (tercer dígito 6 o 9) usan otro verificador; aquí solo se
 * revisa la forma, porque el SRI ha emitido RUC que no lo cumplen.
 */
const provinciaValida = (n: number) => (n >= 1 && n <= 24) || n === 30;

export function esCedulaValida(texto: string): boolean {
  if (!/^\d{10}$/.test(texto)) return false;
  const d = [...texto].map(Number);
  if (!provinciaValida(d[0] * 10 + d[1]) || d[2] >= 6) return false;
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let v = d[i] * (i % 2 === 0 ? 2 : 1);
    if (v > 9) v -= 9;
    suma += v;
  }
  return (10 - (suma % 10)) % 10 === d[9];
}

export function esRucValido(texto: string): boolean {
  if (!/^\d{13}$/.test(texto) || Number(texto.slice(10)) < 1) return false;
  if (!provinciaValida(Number(texto.slice(0, 2)))) return false;
  const tercero = Number(texto[2]);
  if (tercero < 6) return esCedulaValida(texto.slice(0, 10));
  return tercero === 6 || tercero === 9;
}

/** Pasaporte: letras y números, de 5 a 20. */
export function esPasaporteValido(texto: string): boolean {
  return /^[A-Za-z0-9]{5,20}$/.test(texto);
}
