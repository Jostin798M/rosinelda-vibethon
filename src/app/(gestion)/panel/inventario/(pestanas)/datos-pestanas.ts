/**
 * Lo que comparten las tres pestañas del inventario: Productos (lo que se
 * vende suelto), Armar helado (bases, sabores y toppings: la porción y el
 * precio de cada parte) y Materia prima (el stock).
 */
import "server-only";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { NOMBRE_TIPO } from "@/lib/cantidades";
import { PARTES_DE_HELADO } from "@/lib/partes-helado";
import type { OtraSeccion } from "./buscar-en-otra";

export const PESTANA = {
  productos: { seccion: "Productos", href: "/panel/inventario", orden: 0 },
  armar: {
    seccion: "Armar helado",
    href: "/panel/inventario/armar-helado",
    orden: 1,
  },
  bodega: {
    seccion: "Materia prima",
    href: "/panel/inventario/materia-prima",
    orden: 2,
  },
} as const;
type Clave = keyof typeof PESTANA;

export async function datosDeInventario({
  conInactivos,
  conBodega,
}: {
  conInactivos: boolean;
  conBodega: boolean;
}) {
  const [productos, insumos] = await Promise.all([
    disponibilidadDeProductos(db, { incluirInactivos: conInactivos }),
    conBodega ? listarInsumos(db) : null,
  ]);
  const esParte = (p: { categoriaSlug: string }) =>
    PARTES_DE_HELADO.includes(p.categoriaSlug);
  const sueltos = productos.filter((p) => !esParte(p));
  const partes = productos.filter(esParte);
  const buscables: Partial<Record<Clave, { nombre: string; texto: string }[]>> =
    {
      productos: sueltos.map((p) => ({
        nombre: p.nombre,
        texto: `${p.nombre} ${p.categoria}`,
      })),
      armar: partes.map((p) => ({
        nombre: p.nombre,
        texto: `${p.nombre} ${p.categoria}`,
      })),
      ...(insumos && {
        bodega: insumos.map((i) => ({
          nombre: i.nombre,
          texto: `${i.nombre} ${NOMBRE_TIPO[i.tipo]}`,
        })),
      }),
    };
  /** Las otras pestañas (con lo que tienen), para sugerir la búsqueda. */
  const otras = (actual: Clave): OtraSeccion[] =>
    (Object.keys(PESTANA) as Clave[])
      .filter((k) => k !== actual && buscables[k])
      .map((k) => ({
        seccion: PESTANA[k].seccion,
        href: PESTANA[k].href,
        otros: buscables[k] ?? [],
        haciaAdelante: PESTANA[k].orden > PESTANA[actual].orden,
      }));
  return { sueltos, partes, insumos, otras };
}
