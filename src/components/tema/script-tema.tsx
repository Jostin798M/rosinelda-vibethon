/**
 * Pone el tema antes de que se pinte la página, para que el modo oscuro
 * no parpadee en claro al cargar. Si la persona nunca eligió, sigue al
 * sistema.
 */
const codigo = `(function(){try{var t=localStorage.getItem("tema");if(t!=="oscuro"&&t!=="claro")t=matchMedia("(prefers-color-scheme: dark)").matches?"oscuro":"claro";document.documentElement.dataset.tema=t}catch(e){}})()`;

export function ScriptTema() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: código fijo escrito aquí, sin datos de nadie.
  return <script dangerouslySetInnerHTML={{ __html: codigo }} />;
}
