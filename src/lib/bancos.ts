/**
 * Bancos y cooperativas de Ecuador para las cuentas de transferencia.
 *
 * No se usan sus logotipos (son marcas registradas): cada uno tiene un
 * sello propio con su color y sus iniciales, para reconocerlo de un
 * vistazo. Agregar uno es solo sumar una línea aquí.
 */
export type Banco = {
  slug: string;
  nombre: string;
  /** Iniciales del sello (1 a 3 letras). */
  sigla: string;
  fondo: string;
  letra: string;
};

export const BANCOS = [
  {
    slug: "pichincha",
    nombre: "Banco Pichincha",
    sigla: "P",
    fondo: "#ffdd00",
    letra: "#0f265c",
  },
  {
    slug: "guayaquil",
    nombre: "Banco Guayaquil",
    sigla: "BG",
    fondo: "#d2006e",
    letra: "#ffffff",
  },
  {
    slug: "pacifico",
    nombre: "Banco del Pacífico",
    sigla: "BP",
    fondo: "#0059a8",
    letra: "#ffffff",
  },
  {
    slug: "produbanco",
    nombre: "Produbanco",
    sigla: "PB",
    fondo: "#00833e",
    letra: "#ffffff",
  },
  {
    slug: "internacional",
    nombre: "Banco Internacional",
    sigla: "BI",
    fondo: "#e2231a",
    letra: "#ffffff",
  },
  {
    slug: "bolivariano",
    nombre: "Banco Bolivariano",
    sigla: "BB",
    fondo: "#00305f",
    letra: "#ffffff",
  },
  {
    slug: "austro",
    nombre: "Banco del Austro",
    sigla: "BA",
    fondo: "#1d3f8f",
    letra: "#ffcc00",
  },
  {
    slug: "machala",
    nombre: "Banco de Machala",
    sigla: "BM",
    fondo: "#00843d",
    letra: "#ffe14d",
  },
  {
    slug: "loja",
    nombre: "Banco de Loja",
    sigla: "BL",
    fondo: "#007a3d",
    letra: "#ffffff",
  },
  {
    slug: "banecuador",
    nombre: "BanEcuador",
    sigla: "BE",
    fondo: "#f7a600",
    letra: "#1b3a6b",
  },
  {
    slug: "solidario",
    nombre: "Banco Solidario",
    sigla: "BS",
    fondo: "#e85d0c",
    letra: "#ffffff",
  },
  {
    slug: "jep",
    nombre: "Cooperativa JEP",
    sigla: "JEP",
    fondo: "#009640",
    letra: "#ffffff",
  },
  {
    slug: "atuntaqui",
    nombre: "Cooperativa Atuntaqui",
    sigla: "CA",
    fondo: "#0b4ea2",
    letra: "#ffffff",
  },
  {
    slug: "pablo-munoz-vega",
    nombre: "Cooperativa Pablo Muñoz Vega",
    sigla: "PMV",
    fondo: "#c8102e",
    letra: "#ffffff",
  },
  {
    slug: "otro",
    nombre: "Otro banco",
    sigla: "$",
    fondo: "#6b4a3a",
    letra: "#ffffff",
  },
] as const satisfies readonly Banco[];

export type SlugBanco = (typeof BANCOS)[number]["slug"];

export function bancoDe(slug: string): Banco {
  return BANCOS.find((b) => b.slug === slug) ?? BANCOS[BANCOS.length - 1];
}

export const TIPOS_CUENTA = ["ahorros", "corriente"] as const;
export type TipoCuenta = (typeof TIPOS_CUENTA)[number];
export const NOMBRE_TIPO_CUENTA: Record<TipoCuenta, string> = {
  ahorros: "Ahorros",
  corriente: "Corriente",
};

/** «Cuenta de ahorros» / «Cuenta corriente». */
export const CUENTA_DE_TIPO: Record<TipoCuenta, string> = {
  ahorros: "Cuenta de ahorros",
  corriente: "Cuenta corriente",
};

/** Texto para copiar y pegar en un chat con el cliente. */
export function textoDeCuenta(c: {
  banco: string;
  tipo: TipoCuenta;
  numero: string;
  titular: string;
  identificacion: string;
  correo: string | null;
}) {
  return [
    bancoDe(c.banco).nombre,
    `${CUENTA_DE_TIPO[c.tipo]}: ${c.numero}`,
    `Titular: ${c.titular}`,
    `C.I./RUC: ${c.identificacion}`,
    c.correo ? `Correo: ${c.correo}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}
