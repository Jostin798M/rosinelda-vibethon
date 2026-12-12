/**
 * Coloca un panel flotante (popover) junto a su botón: debajo, o encima
 * si abajo no cabe, sin salirse de la pantalla.
 */
export function colocarJunto(
  boton: HTMLElement | null,
  panel: HTMLElement | null,
  { ancho = 320, alto = 420 }: { ancho?: number; alto?: number } = {},
) {
  const b = boton?.getBoundingClientRect();
  if (!b || !panel) return;
  const margen = 12;
  const w = Math.min(ancho, window.innerWidth - margen * 2);
  panel.style.width = `${w}px`;
  panel.style.left = `${Math.min(Math.max(margen, b.left + b.width / 2 - w / 2), window.innerWidth - w - margen)}px`;
  const abajo = window.innerHeight - b.bottom - margen;
  const arriba = b.top - margen;
  const haciaArriba = abajo < 200 && arriba > abajo;
  panel.style.maxHeight = `${Math.min(alto, haciaArriba ? arriba : abajo) - 6}px`;
  if (haciaArriba) {
    panel.style.top = "auto";
    panel.style.bottom = `${window.innerHeight - b.top + 6}px`;
  } else {
    panel.style.bottom = "auto";
    panel.style.top = `${b.bottom + 6}px`;
  }
}
