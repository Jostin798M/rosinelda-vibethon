import { Escena } from "@/components/movimiento/escena";
import { PERIODOS_PANEL } from "@/datos/resumen";
import { exigirPermiso } from "@/lib/sesion";
import { PanelAdmin } from "../inicio/panel-admin";
import { Refrescar } from "../inicio/refrescar";
import { DescargarPdf } from "./descargar-pdf";

export const metadata = { title: "Informe" };

/**
 * Informe: todas las cifras del local por periodo (lo que antes estaba en
 * el Inicio), con descarga en Excel y en PDF.
 */
export default async function PaginaInforme({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  await exigirPermiso("resumen:local");
  const q = await searchParams;
  const periodo = PERIODOS_PANEL.find((p) => p === q.periodo) ?? "hoy";
  return (
    <Escena>
      <section className="max-w-7xl">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="entrada text-4xl">Informe</h1>
            <p className="entrada mt-2 max-w-2xl text-chocolate-600 [--paso:1]">
              Todo lo que pasó en el local en el periodo que elijas. Para
              llevarlo a una reunión o guardarlo, descárgalo en PDF: va con
              gráficas y la explicación de cada cifra.
            </p>
          </div>
          <div className="entrada [--paso:2]">
            <DescargarPdf actual={periodo} />
          </div>
        </header>
        <PanelAdmin periodo={periodo} />
        <Refrescar />
      </section>
    </Escena>
  );
}
