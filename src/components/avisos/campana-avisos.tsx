import { avisosPendientes } from "@/datos/avisos";
import { db } from "@/db";
import { puede } from "@/lib/permisos";
import { exigirSesion } from "@/lib/sesion";
import { Campana } from "./campana";

/** La campana, solo para quien puede ver avisos (administración). */
export async function CampanaAvisos({ oscura }: { oscura?: boolean }) {
  const { user } = await exigirSesion();
  if (!puede(user.role, "avisos:ver")) return null;
  return <Campana inicial={await avisosPendientes(db)} oscura={oscura} />;
}
