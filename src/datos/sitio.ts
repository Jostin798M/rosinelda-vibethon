import { and, eq, isNull } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { producto } from "@/db/esquema/catalogo";
import { PUBLICACIONES_EN_SITIO } from "@/db/esquema/sitio";
import { estadoDePromocion } from "@/lib/promociones";
import { obtenerAjustes } from "./ajustes";
import { disponibilidadDeProductos } from "./disponibilidad";
import { conPromociones, listarPromociones } from "./promociones";
import { listarPublicaciones } from "./publicaciones";
import { mediosDelSitio } from "./recursos";
import { masVendidos, nombreDeSabor, saboresMasVendidos } from "./resumen";
import { textosDelSitio } from "./textos-sitio";

const DIA = 24 * 60 * 60 * 1000;

/**
 * Todo lo que muestra el sitio público, leído de la base en cada visita:
 * un cambio en el panel (precio, foto, promoción, producto agotado) se ve
 * aquí al recargar.
 */
export async function datosDelSitio(db: DbOTx, ahora = new Date()) {
  const [
    local,
    disponibles,
    extras,
    promociones,
    favoritos,
    textos,
    posts,
    medios,
    topSabores,
  ] = await Promise.all([
    obtenerAjustes(db),
    disponibilidadDeProductos(db),
    db
      .select({
        id: producto.id,
        slug: producto.slug,
        descripcion: producto.descripcion,
        destacado: producto.destacado,
      })
      .from(producto)
      .where(and(isNull(producto.eliminadoEn), eq(producto.activo, true))),
    listarPromociones(db),
    masVendidos(
      db,
      { desde: new Date(ahora.getTime() - 7 * DIA), hasta: ahora },
      { limite: 5 },
    ),
    textosDelSitio(db),
    listarPublicaciones(db, true).limit(PUBLICACIONES_EN_SITIO),
    mediosDelSitio(db),
    saboresMasVendidos(
      db,
      { desde: new Date(ahora.getTime() - 7 * DIA), hasta: ahora },
      { limite: 10 },
    ),
  ]);

  const porId = new Map(extras.map((e) => [e.id, e]));
  const conPrecio = await conPromociones(db, disponibles, ahora);
  const productos = conPrecio.map((p) => ({
    ...p,
    slug: porId.get(p.id)?.slug ?? "",
    descripcion: porId.get(p.id)?.descripcion ?? null,
    destacado: porId.get(p.id)?.destacado ?? false,
  }));

  // Agrupados por categoría, en el orden del catálogo. Los sabores sueltos
  // y los toppings se piden dentro de un helado: no van en la carta.
  const categorias: {
    slug: string;
    nombre: string;
    productos: typeof productos;
  }[] = [];
  for (const p of productos) {
    if (p.categoriaSlug === "sabores" || p.categoriaSlug === "toppings")
      continue;
    let c = categorias.at(-1);
    if (c?.slug !== p.categoriaSlug) {
      c = { slug: p.categoriaSlug, nombre: p.categoria, productos: [] };
      categorias.push(c);
    }
    c.productos.push(p);
  }

  // El más pedido de la semana que hoy se puede servir.
  const favorito =
    favoritos
      .map((f) => productos.find((p) => p.id === f.productoId))
      .find((p) => p && p.estado !== "agotado") ?? null;

  // Los sabores de bola que hoy se pueden servir, con su foto.
  const sabores = productos
    .filter(
      (p) =>
        p.categoriaSlug === "sabores" && p.estado !== "agotado" && p.imagenUrl,
    )
    .map((p) => ({
      id: p.id,
      nombre: nombreDeSabor(p.nombre),
      imagenUrl: p.imagenUrl ?? "",
      precioCentavos: p.precioCentavos,
      descripcion: p.descripcion,
    }));

  // Helado del día: el sabor que más salió en la semana y hoy se puede servir.
  const heladoDelDia =
    topSabores
      .map((t) => {
        const s = sabores.find(
          (x) => x.nombre.toLowerCase() === t.sabor.toLowerCase(),
        );
        return s ? { ...s, gramos: t.gramos, ventas: t.ventas } : null;
      })
      .find((s) => s !== null) ?? null;

  return {
    local,
    textos,
    medios,
    publicaciones: posts,
    categorias,
    sabores,
    heladoDelDia,
    favorito,
    promociones: promociones.filter(
      (p) => estadoDePromocion(p, ahora) === "vigente",
    ),
  };
}

export type DatosDelSitio = Awaited<ReturnType<typeof datosDelSitio>>;
export type ProductoDelSitio =
  DatosDelSitio["categorias"][number]["productos"][number];

/**
 * ¿Está abierto ahora? Lee las horas del texto del horario («de 09:00 a
 * 19:45») y las compara con la hora de Ecuador. Si no hay horas, null.
 */
export function abiertoAhora(horario: string | null, ahora = new Date()) {
  const horas = horario?.match(/(\d{1,2}):(\d{2})/g);
  if (!horas || horas.length < 2) return null;
  const minutos = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  const abre = minutos(horas[0] ?? "");
  const cierra = minutos(horas[1] ?? "");
  const ecuador = new Date(ahora.getTime() - 5 * 60 * 60 * 1000);
  const actual = ecuador.getUTCHours() * 60 + ecuador.getUTCMinutes();
  return {
    abierto: actual >= abre && actual < cierra,
    abre: horas[0] ?? "",
    cierra: horas[1] ?? "",
  };
}
