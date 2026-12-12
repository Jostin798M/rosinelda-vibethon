/**
 * Mientras una capa de sesión (entrada al panel o salida al login) está
 * encima, los cambios de página van sin transición de vista: si no, el
 * contenido nuevo saldría y volvería a entrar por encima o justo después.
 *
 * Al entrar o salir se navega y además se refrescan los datos
 * (`router.refresh`): ese refresco puede terminar cuando la capa ya se
 * fue y disparar otra transición que hace parpadear la página. Por eso la
 * calma sigue un rato después de quitar la capa.
 */
let activas = 0;
const MARGEN_MS = 3000;

export function aquietarTransiciones() {
  activas++;
  document.documentElement.classList.add("transicion-quieta");
  let soltada = false;
  return () => {
    if (soltada) return;
    soltada = true;
    setTimeout(() => {
      activas--;
      if (activas === 0)
        document.documentElement.classList.remove("transicion-quieta");
    }, MARGEN_MS);
  };
}
