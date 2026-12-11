import "server-only";
import { crearDb, urlDesdeEntorno } from "./conexion";

const { url, authToken } = urlDesdeEntorno();

/** Conexión que usa la aplicación. `server-only` impide importarla desde el navegador. */
export const db = crearDb(url, authToken);
