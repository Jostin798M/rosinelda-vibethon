/**
 * Lo que comparten las dos listas de Bodega: Productos (lo que se vende
 * suelto y las partes de «Armar helado») e Inventario (la materia prima).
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
  bodega: {
    seccion: "Inventario",
    href: "/panel/inventario/materia-prima",
    orden: 1,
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
  const [todos, insumos] = await Promise.all([
    disponibilidadDeProductos(db, { incluirInactivos: conInactivos }),
    conBodega ? listarInsumos(db) : null,
  ]);
  // Primero lo que se vende suelto; después las partes de «Armar helado».
  const esParte = (p: { categoriaSlug: string }) =>
    PARTES_DE_HELADO.includes(p.categoriaSlug);
  const productos = [
    ...todos.filter((p) => !esParte(p)),
    ...todos.filter(esParte),
  ];
  const buscables: Partial<Record<Clave, { nombre: string; texto: string }[]>> =
    {
      productos: productos.map((p) => ({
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
  /** La otra lista (con lo que tiene), para sugerir la búsqueda. */
  const otras = (actual: Clave): OtraSeccion[] =>
    (Object.keys(PESTANA) as Clave[])
      .filter((k) => k !== actual && buscables[k])
      .map((k) => ({
        seccion: PESTANA[k].seccion,
        href: PESTANA[k].href,
        otros: buscables[k] ?? [],
        haciaAdelante: PESTANA[k].orden > PESTANA[actual].orden,
      }));
  return { productos, insumos, otras };
}
