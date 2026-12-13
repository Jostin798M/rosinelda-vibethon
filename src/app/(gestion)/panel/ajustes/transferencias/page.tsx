import { Escena } from "@/components/movimiento/escena";
import { listarCuentas } from "@/datos/cuentas-bancarias";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { CuentasBancarias } from "../cuentas-bancarias";
import { EncabezadoAjuste } from "../encabezado";

export const metadata = { title: "Cuentas para transferencias" };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  const cuentas = await listarCuentas(db);
  return (
    <Escena>
      <EncabezadoAjuste
        titulo="Cuentas para transferencias"
        descripcion="Caja las ve al cobrar con transferencia, listas para copiar y enviar al cliente."
      />
      <div className="entrada [--paso:1]">
        <CuentasBancarias cuentas={cuentas} />
      </div>
    </Escena>
  );
}
