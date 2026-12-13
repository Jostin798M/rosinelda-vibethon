/**
 * Decide, antes de pintar, si se muestra la pantalla de carga del sitio
 * (ver CargaInicial). Va en el <head> del layout raíz, que React nunca
 * vuelve a dibujar: así corre solo al cargar la página entera, nunca al
 * cambiar de página sin recargar.
 *
 * Solo en el sitio público (no en /panel ni /ingresar). La primera vez de
 * la sesión es la carga completa; después, una versión rápida
 * (data-carga-rapida). Si la página no tiene telón (p. ej. el 404), se
 * desmarca al leer el HTML. Al salir del 404 (sin-telon) no se muestra,
 * para no tapar la transición. Seguro: a los 8 s se quita igual.
 */
const codigo = `(function(){var p=location.pathname;if(p.indexOf("/panel")===0||p.indexOf("/ingresar")===0)return;var h=document.documentElement;try{if(sessionStorage.getItem("sin-telon")){sessionStorage.removeItem("sin-telon");return}}catch(e){}h.dataset.carga="mostrando";try{if(sessionStorage.getItem("sitio-visto"))h.dataset.cargaRapida="1"}catch(e){}setTimeout(function(){if(h.dataset.carga==="mostrando")h.dataset.carga="lista"},8000);document.addEventListener("DOMContentLoaded",function(){if(!document.querySelector(".carga-sitio"))h.dataset.carga="lista"})})()`;

export function ScriptCarga() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: código fijo escrito aquí, sin datos de nadie.
  return <script dangerouslySetInnerHTML={{ __html: codigo }} />;
}
