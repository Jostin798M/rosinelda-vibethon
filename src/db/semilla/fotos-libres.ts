/**
 * Fotos de licencia libre (Wikimedia Commons) para lo que no tiene foto
 * propia del local: insumos y sabores. Están en Blob bajo libres/<slug>.
 * Autores y licencias: docs/creditos-fotos.md.
 *
 * El insumo de un sabor usa la foto de su fruta («Helado de mora» y «Mora»
 * comparten la de la mora); la bola que se vende, una foto de una bola de
 * helado de ese color (bola-<slug>).
 */
const SABOR: Record<string, string> = {
  babaco: "babaco",
  café: "cafe-grano",
  chocolate: "cacao",
  coco: "coco",
  fresa: "fresa",
  guanábana: "guanabana",
  guayaba: "guayaba",
  limón: "limon",
  mango: "mango",
  maracuyá: "maracuya",
  mora: "mora",
  mortiño: "mortino",
  naranja: "naranja",
  naranjilla: "naranjilla",
  piña: "pina",
  "ron pasas": "pasas",
  taxo: "taxo",
  "tomate de árbol": "tomate-de-arbol",
  uva: "uva",
  vainilla: "vainilla",
};

/** Slug de la foto de la bola cuando no coincide con el de la fruta. */
const BOLA: Record<string, string> = {
  "cafe-grano": "cafe",
  cacao: "chocolate",
  pasas: "ron-pasas",
};

const POR_NOMBRE: Record<string, string> = {
  // Insumos
  Banano: "banano",
  Piña: "pina",
  Papaya: "papaya",
  Mango: "mango",
  Mora: "mora",
  "Durazno en almíbar": "durazno",
  "Café en grano": "cafe-grano",
  "Chocolate en polvo": "cacao-polvo",
  Leche: "leche",
  "Crema chantilly": "crema-chantilly",
  "Queso rallado": "queso-rallado",
  "Queso en lonchas": "queso-lonchas",
  Huevos: "huevos",
  Jamón: "jamon",
  "Pan de molde": "pan-molde",
  Nachos: "nachos",
  Aceitunas: "aceitunas",
  "Mezcla para crepes": "crepes",
  "Mezcla para waffles": "waffles",
  Conos: "cono",
  Barquillos: "barquillos",
  "Canastas de galleta": "canasta-galleta",
  Vasos: "vasos",
  Grageas: "grageas",
  Nutella: "crema-avellanas",
  "Salsa de chocolate": "salsa-chocolate",
  "Salsa de mora": "salsa-mora",
  "Jarabe para granizado": "jarabe",
  Hielo: "hielo",
  "Paletas de fruta": "paletas",
  Humitas: "humita",
  Quimbolitos: "quimbolito",
  "Tamales lojanos": "tamal",
  Arepas: "arepa",
  Quesadillas: "quesadilla",
  // Productos sin foto propia
  Cono: "cono",
  Vasito: "vasito-helado",
  "Canasta de galleta": "canasta-galleta",
  "Fruta picada": "fruta-picada",
  "Batido de fresa": "batido-fresa",
  "Jugo de mora": "jugo-mora",
  "Café pasado": "cafe-pasado",
  Capuchino: "capuchino",
  Mocaccino: "mocaccino",
  Arepa: "arepa",
  Humita: "humita",
  Quesadilla: "quesadilla",
  Quimbolito: "quimbolito",
  "Tamal lojano": "tamal",
};

/** Slug de la foto libre que corresponde a un insumo o producto, si hay. */
export function fotoLibre(nombre: string): string | null {
  if (POR_NOMBRE[nombre]) return POR_NOMBRE[nombre];
  const [, tipo, nombre_] = /^(Helado|Bola) de (.+)$/.exec(nombre) ?? [];
  const sabor = nombre_ && SABOR[nombre_.toLowerCase()];
  if (!sabor) return null;
  return tipo === "Bola" ? `bola-${BOLA[sabor] ?? sabor}` : sabor;
}
