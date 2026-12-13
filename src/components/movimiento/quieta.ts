/**
 * Mientras una capa de sesión (entrada al panel o salida al login) está
 * encima, los cambios de página van sin transición de vista: si no, el
 * contenido nuevo saldría y volvería a entrar por encima o justo después.
 *
 * Al entrar o salir se navega y además se refrescan los datos
 * (`router.refresh`): ese refresco puede terminar cuando la capa ya se
 * fue y disparar otra transición que hace parpadear la página. Por eso la
 * calma sigue un rato después de quitar la capa, salvo que la persona
 * toque algo antes: entonces su navegación sí lleva transición.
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
    let hecho = false;
    const terminar = () => {
      if (hecho) return;
      hecho = true;
      clearTimeout(reloj);
      removeEventListener("pointerdown", terminar, true);
      removeEventListener("keydown", terminar, true);
      activas--;
      if (activas === 0)
        document.documentElement.classList.remove("transicion-quieta");
    };
    const reloj = setTimeout(terminar, MARGEN_MS);
    // Si la persona toca algo (p. ej. «Volver al sitio»), esa navegación
    // es suya y lleva transición: la calma termina ya.
    addEventListener("pointerdown", terminar, true);
    addEventListener("keydown", terminar, true);
  };
}
