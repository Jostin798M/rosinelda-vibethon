/**
 * Quién puede hacer qué. Es la única fuente de verdad: la usan el menú
 * del panel (para no mostrar lo que no se puede usar), las páginas y las
 * rutas de API (para impedirlo de verdad en el servidor).
 *
 * Regla de las bases: el administrador tiene acceso total; el cajero
 * vende y consulta, pero no edita catálogo, precios ni inventario.
 */
import type { Rol } from "@/db/esquema/auth";

export const PERMISOS = {
  "panel:ver": ["admin", "cajero"],
  "venta:crear": ["admin", "cajero"],
  "venta:consultar": ["admin", "cajero"],
  /** Pantalla de preparación: ver las órdenes y marcarlas listas. */
  "preparacion:ver": ["admin", "cajero"],
  /** El cajero ve solo las facturas de su turno abierto, sin totales. */
  "factura:consultar": ["admin", "cajero"],
  "factura:anular": ["admin"],
  /** Historial de cierres de caja. El cajero solo ve el suyo al cerrar. */
  "cierres:consultar": ["admin"],
  "catalogo:consultar": ["admin", "cajero"],
  "catalogo:editar": ["admin"],
  /**
   * Bodega (productos e inventario). Caja ve lo agotado en la misma caja
   * y desde ahí pide que se reponga.
   */
  "inventario:consultar": ["admin"],
  /**
   * Materia prima (bodega): stock, capacidad, historial. Caja y meseros no
   * la necesitan para atender; basta con saber qué producto está agotado.
   */
  "insumos:consultar": ["admin"],
  "inventario:editar": ["admin"],
  "sitio:editar": ["admin"],
  /** Crear, editar, pausar y quitar promociones y descuentos. */
  "promociones:gestionar": ["admin"],
  "usuarios:gestionar": ["admin"],
  "ajustes:editar": ["admin"],
  /**
   * Cifras de todo el local en el inicio: lo vendido, por cajero, cierres
   * y bodega. Caja ve solo lo suyo.
   */
  "resumen:local": ["admin"],
  /** Análisis del negocio: pérdidas, compras, pronóstico, márgenes. */
  "analisis:ver": ["admin"],
  /**
   * Dar o no el visto bueno a un cierre que no cuadró, y decidir cuánto
   * se descuenta a cada persona.
   */
  "cierres:revisar": ["admin"],
  /** Avisos de lo que hay que revisar (por ejemplo, cajas que no cuadran). */
  "avisos:ver": ["admin"],
  /** Crear, renombrar, quitar, dividir y unir mesas. */
  "mesas:gestionar": ["admin"],
} as const satisfies Record<string, readonly Rol[]>;

export type Permiso = keyof typeof PERMISOS;

export function puede(
  rol: string | null | undefined,
  permiso: Permiso,
): boolean {
  if (!rol) return false;
  return (PERMISOS[permiso] as readonly string[]).includes(rol);
}
