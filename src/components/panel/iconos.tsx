/** Íconos de las secciones del panel (línea, 24×24, heredan el color). */
export type NombreIcono =
  | "inicio"
  | "informe"
  | "caja"
  | "facturas"
  | "preparacion"
  | "inventario"
  | "cierres"
  | "promociones"
  | "usuarios"
  | "ajustes";

const TRAZOS: Record<NombreIcono, React.ReactNode> = {
  inicio: (
    <>
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1Z" />
    </>
  ),
  informe: (
    <>
      <path d="M6 3.5h8l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1-1.5Z" />
      <path d="M9 17v-3M12 17v-6M15 17v-4" />
    </>
  ),
  caja: (
    <>
      <path d="M4.5 11h15l-1 8.2a1 1 0 0 1-1 .8h-11a1 1 0 0 1-1-.8Z" />
      <path d="M7 11V6.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1V11" />
      <path d="M9.5 8.5h5M9 15.5h6" />
    </>
  ),
  preparacion: (
    <>
      <path d="M4 17.5h16M5.5 17.5a6.5 6.5 0 0 1 13 0" />
      <path d="M12 8.5V7M10.5 7h3M8 20.5h8" />
    </>
  ),
  facturas: (
    <>
      <path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4Z" />
      <path d="M9 8h6M9 11.5h6M9 15h3.5" />
    </>
  ),
  inventario: (
    <>
      <path d="m12 3.5 8 4v9l-8 4-8-4v-9Z" />
      <path d="m4 7.5 8 4 8-4M12 11.5v9" />
    </>
  ),
  cierres: (
    <>
      <rect x="3" y="10" width="18" height="10" rx="1.5" />
      <path d="M3 14h18M10 17h4M6 10V5.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1V10" />
      <path d="M9 7.5h6" />
    </>
  ),
  promociones: (
    <>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l7.6 7.6a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0l-7.6-7.6a1 1 0 0 1-.3-.7Z" />
      <circle cx="8" cy="8" r="1.6" />
    </>
  ),
  usuarios: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14.8c1.6.6 2.7 2.2 3 4.7" />
    </>
  ),
  ajustes: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
};

export function IconoSeccion({
  nombre,
  className = "size-5",
}: {
  nombre: NombreIcono;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {TRAZOS[nombre]}
    </svg>
  );
}
