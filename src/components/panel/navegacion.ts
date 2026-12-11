import type { Permiso } from "@/lib/permisos";

/** Secciones del panel. Se muestran solo las que el rol puede usar. */
export const SECCIONES: { href: string; titulo: string; permiso: Permiso }[] = [
  { href: "/panel", titulo: "Inicio", permiso: "panel:ver" },
  { href: "/panel/caja", titulo: "Caja", permiso: "venta:crear" },
  {
    href: "/panel/inventario",
    titulo: "Inventario",
    permiso: "inventario:consultar",
  },
  {
    href: "/panel/usuarios",
    titulo: "Usuarios",
    permiso: "usuarios:gestionar",
  },
  { href: "/panel/ajustes", titulo: "Ajustes", permiso: "ajustes:editar" },
];

export const NOMBRE_ROL: Record<string, string> = {
  admin: "Administración",
  cajero: "Caja",
};
