import { Pestanas } from "@/components/panel/pestanas";

export const metadata = { title: "Caja" };

/** Caja: venta rápida (se cobra al momento) o cuentas por mesa (al final). */
export default function LayoutCaja({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="max-w-7xl">
      <div className="entrada mb-6 space-y-5">
        <div>
          <h1 className="text-4xl">Caja</h1>
          <p className="mt-2 text-chocolate-600">
            Venta rápida para cobrar al momento; Mesas para ir sumando y cobrar
            al final.
          </p>
        </div>
        <Pestanas
          etiqueta="Formas de atender"
          nombre="caja-pestana"
          pestanas={[
            { href: "/panel/caja", titulo: "Venta rápida" },
            {
              href: "/panel/caja/mesas",
              titulo: "Mesas",
              incluyeSubrutas: true,
            },
          ]}
        />
      </div>
      {children}
    </section>
  );
}
