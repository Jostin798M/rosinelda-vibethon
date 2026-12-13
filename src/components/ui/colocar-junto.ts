/**
 * Coloca un panel flotante (popover) junto a su botón: debajo, o encima
 * si abajo no cabe y arriba hay más lugar. Si ni así cabe entero, se
 * limita al espacio que hay y se desplaza por dentro, para que nunca se
 * corte en el borde de la pantalla. Conviene llamarla ya abierto (en el
 * evento toggle), cuando el panel tiene su alto real.
 */
export function colocarJunto(
  boton: HTMLElement | null,
  panel: HTMLElement | null,
  { ancho = 320, alto = 420 }: { ancho?: number; alto?: number } = {},
) {
  const b = boton?.getBoundingClientRect();
  if (!b || !panel) return;
  cerrarAlDesplazar(panel);
  const margen = 12;
  const w = Math.min(ancho, window.innerWidth - margen * 2);
  panel.style.width = `${w}px`;
  panel.style.left = `${Math.min(Math.max(margen, b.left + b.width / 2 - w / 2), window.innerWidth - w - margen)}px`;
  const abajo = window.innerHeight - b.bottom - margen;
  const arriba = b.top - margen;
  const necesita = Math.max(panel.scrollHeight, Math.min(alto, 200));
  const haciaArriba = necesita > abajo && arriba > abajo;
  panel.style.maxHeight = `${Math.max(160, haciaArriba ? arriba - 6 : abajo - 6)}px`;
  panel.style.overflowY = "auto";
  if (haciaArriba) {
    panel.style.top = "auto";
    panel.style.bottom = `${window.innerHeight - b.top + 6}px`;
  } else {
    panel.style.bottom = "auto";
    panel.style.top = `${b.bottom + 6}px`;
  }
}

const vigilados = new WeakSet<HTMLElement>();

/**
 * El panel queda fijo en la pantalla: si la página se desplaza, se
 * despegaría de su botón y taparía lo que se está mirando. Se cierra al
 * bajar o subir la página (desplazarse dentro del panel no cuenta).
 */
export function cerrarAlDesplazar(panel: HTMLElement) {
  if (vigilados.has(panel)) return;
  vigilados.add(panel);
  const inicio = { y: window.scrollY };
  const desplazar = (e: Event) => {
    if (!panel.matches(":popover-open")) return;
    if (e.target instanceof Node && panel.contains(e.target)) return;
    if (e.target !== document || Math.abs(window.scrollY - inicio.y) > 40)
      panel.hidePopover();
  };
  panel.addEventListener("toggle", (e) => {
    if ((e as ToggleEvent).newState === "open") inicio.y = window.scrollY;
  });
  document.addEventListener("scroll", desplazar, {
    capture: true,
    passive: true,
  });
}
