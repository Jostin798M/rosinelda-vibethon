/**
 * Las secciones de Ajustes, como la configuración de un navegador: cada
 * una en su página, con un submenú a la izquierda (o una lista en el
 * celular).
 */
export const SECCIONES_AJUSTES = [
  {
    slug: "local",
    titulo: "El local",
    descripcion: "Nombre, dirección, horario y mapa.",
  },
  {
    slug: "contacto",
    titulo: "Contacto y redes",
    descripcion: "Teléfono, WhatsApp, correo y redes sociales.",
  },
  {
    slug: "cajas",
    titulo: "Cajas",
    descripcion: "Cuántos puntos de cobro hay y cómo se llaman.",
  },
  {
    slug: "transferencias",
    titulo: "Cuentas para transferencias",
    descripcion: "Las que caja muestra al cobrar con transferencia.",
  },
  {
    slug: "impuestos",
    titulo: "Impuestos y facturación",
    descripcion: "IVA, razón social, RUC y numeración de facturas.",
  },
  {
    slug: "sitio",
    titulo: "Textos del sitio web",
    descripcion: "Portada, «Nosotros» y la cinta de frases.",
  },
  {
    slug: "recursos",
    titulo: "Imágenes y videos",
    descripcion: "El video de la portada y las fotos del sitio.",
  },
  {
    slug: "publicaciones",
    titulo: "Publicaciones de redes",
    descripcion: "Los posts que se muestran en el sitio.",
  },
  {
    slug: "legales",
    titulo: "Privacidad y términos",
    descripcion: "Las políticas que se publican en el sitio.",
  },
] as const;

export type SeccionAjustes = (typeof SECCIONES_AJUSTES)[number]["slug"];

const TRAZOS: Record<SeccionAjustes, React.ReactNode> = {
  local: (
    <>
      <path d="M4 9.5 5.5 4h13L20 9.5" />
      <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
      <path d="M5.5 12v8h13v-8M10 20v-4.5h4V20" />
    </>
  ),
  contacto: (
    <>
      <path d="M4.5 18.5 5.6 15A7.5 7.5 0 1 1 9 18.4Z" />
      <path d="M9 11h.01M12.5 11h.01M16 11h.01" />
    </>
  ),
  cajas: (
    <>
      <rect x="3" y="10" width="18" height="10" rx="1.5" />
      <path d="M3 14h18M10 17h4M6 10V5.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1V10" />
    </>
  ),
  transferencias: (
    <>
      <path d="M3.5 9 12 4l8.5 5M5 9v8M9.5 9v8M14.5 9v8M19 9v8M3.5 20h17" />
    </>
  ),
  impuestos: (
    <>
      <path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8Z" />
      <path d="m9.5 13.5 5-5M9.75 9h.01M14.25 13h.01" />
    </>
  ),
  sitio: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="M3 8.5h18M7 13h6M7 16h10" />
    </>
  ),
  recursos: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.7" />
      <path d="m21 15.5-5-5-9.5 9" />
    </>
  ),
  publicaciones: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="3.8" />
      <path d="M16.8 7.2h.01" />
    </>
  ),
  legales: (
    <>
      <path d="M12 3.5 5 6v5.5c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
};

export function IconoAjuste({ seccion }: { seccion: SeccionAjustes }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0"
    >
      {TRAZOS[seccion]}
    </svg>
  );
}
