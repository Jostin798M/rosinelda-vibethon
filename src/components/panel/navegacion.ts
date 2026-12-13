import type { Permiso } from "@/lib/permisos";
import type { NombreIcono } from "./iconos";

/** Secciones del panel. Se muestran solo las que el rol puede usar. */
export const SECCIONES: {
  href: string;
  titulo: string;
  permiso: Permiso;
  icono: NombreIcono;
}[] = [
  { href: "/panel", titulo: "Inicio", permiso: "panel:ver", icono: "inicio" },
  {
    href: "/panel/informe",
    titulo: "Informe",
    permiso: "resumen:local",
    icono: "informe",
  },
  {
    href: "/panel/caja",
    titulo: "Caja",
    permiso: "venta:crear",
    icono: "caja",
  },
  {
    href: "/panel/preparacion",
    titulo: "Preparación",
    permiso: "preparacion:ver",
    icono: "preparacion",
  },
  {
    href: "/panel/facturas",
    titulo: "Facturas",
    permiso: "factura:consultar",
    icono: "facturas",
  },
  {
    href: "/panel/cierres",
    titulo: "Cierres de caja",
    permiso: "cierres:consultar",
    icono: "cierres",
  },
  {
    href: "/panel/inventario",
    titulo: "Bodega",
    permiso: "inventario:consultar",
    icono: "inventario",
  },
  {
    href: "/panel/promociones",
    titulo: "Promociones",
    permiso: "promociones:gestionar",
    icono: "promociones",
  },
  {
    href: "/panel/usuarios",
    titulo: "Usuarios",
    permiso: "usuarios:gestionar",
    icono: "usuarios",
  },
  {
    href: "/panel/ajustes",
    titulo: "Ajustes",
    permiso: "ajustes:editar",
    icono: "ajustes",
  },
];

export const NOMBRE_ROL: Record<string, string> = {
  admin: "Administración",
  cajero: "Caja",
};
