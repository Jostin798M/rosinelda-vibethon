import { CargaInicial } from "@/components/sitio/carga-inicial";

/** Lo común a las páginas del sitio público: la pantalla de carga inicial. */
export default function LayoutSitio({ children }: LayoutProps<"/">) {
  return (
    <>
      <CargaInicial />
      {children}
    </>
  );
}
