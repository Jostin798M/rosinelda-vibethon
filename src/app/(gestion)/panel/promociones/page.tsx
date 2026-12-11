import { Escena } from "@/components/movimiento/escena";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import {
  aTextoDeFecha,
  categoriasParaPromocion,
  conPromociones,
  listarPromociones,
  sugerencias,
} from "@/datos/promociones";
import { db } from "@/db";
import { PARTES_DE_HELADO } from "@/lib/partes-helado";
import { estadoDePromocion } from "@/lib/promociones";
import { exigirPermiso } from "@/lib/sesion";
import { Promociones } from "./promociones";

export const metadata = { title: "Promociones" };

export default async function PaginaPromociones() {
  await exigirPermiso("promociones:gestionar");
  const [promociones, productos, categorias] = await Promise.all([
    listarPromociones(db),
    disponibilidadDeProductos(db).then((ps) => conPromociones(db, ps)),
    categoriasParaPromocion(db),
  ]);
  const ahora = new Date();
  return (
    <Escena>
      <section className="max-w-5xl">
        <div className="entrada mb-8">
          <h1 className="text-4xl">Promociones</h1>
          <p className="mt-2 max-w-2xl text-chocolate-600">
            Precios especiales y descuentos. Caja los aplica solos el día que
            tocan, y salen en el sitio. Arriba, lo que más tienes en bodega:
            buenos candidatos para moverlo.
          </p>
        </div>
        <div className="entrada [--paso:1]">
          <Promociones
            hoy={aTextoDeFecha(ahora)}
            promociones={promociones.map((p) => ({
              ...p,
              estado: estadoDePromocion(p, ahora),
              inicia: aTextoDeFecha(p.iniciaEn),
              // terminaEn es el inicio del día siguiente: se muestra el último día.
              termina: p.terminaEn
                ? aTextoDeFecha(new Date(p.terminaEn.getTime() - 1))
                : "",
            }))}
            productos={productos.map((p) => ({
              id: p.id,
              nombre: p.nombre,
              imagenUrl: p.imagenUrl,
              categoriaId: p.categoriaId,
              precioCentavos: p.precioNormalCentavos,
              porciones: p.porciones,
            }))}
            categorias={categorias}
            sugeridos={sugerencias(
              productos.filter(
                (p) => !PARTES_DE_HELADO.includes(p.categoriaSlug),
              ),
            ).map((p) => p.id)}
          />
        </div>
      </section>
    </Escena>
  );
}
