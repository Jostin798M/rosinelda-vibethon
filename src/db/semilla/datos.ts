/**
 * Datos de demostración de Rosinelda.
 *
 * Productos, sabores y datos del local salen de la investigación del
 * negocio (materiales de la marca y fuentes públicas). Los precios, las
 * recetas y el stock son supuestos razonables para la demo: el negocio
 * no publica precios.
 */
import type { TipoInsumo, Unidad } from "../esquema";

type Insumo = {
  nombre: string;
  unidad: Unidad;
  tipo: TipoInsumo;
  stock: number;
  minimo: number;
  /** Lo que cabe en bodega llena; si no se indica, se calcula. */
  capacidad?: number;
  /** Elemento gráfico real de la marca (carpeta sitio/ en Blob), si lo hay. */
  elemento?: string;
};

/** [nombre del insumo, cantidad en su unidad] */
type Receta = [string, number][];

type Producto = {
  slug: string;
  nombre: string;
  precio: number; // centavos
  descripcion?: string;
  receta: Receta;
  destacado?: boolean;
  /** Slug del archivo de foto/video en Blob, si tiene. */
  medio?: string;
};

type Categoria = {
  slug: string;
  nombre: string;
  descripcion: string;
  productos: Producto[];
};

// --- Sabores ---------------------------------------------------------------
// Los cinco primeros aparecen en prensa como sabores de Rosinelda; el resto
// son frutas típicas de la zona.
export const SABORES = [
  "Naranjilla",
  "Mora",
  "Guanábana",
  "Piña",
  "Tomate de árbol",
  "Fresa",
  "Maracuyá",
  "Mango",
  "Coco",
  "Taxo",
  "Babaco",
  "Mortiño",
  "Naranja",
  "Limón",
  "Guayaba",
  "Uva",
  "Chocolate",
  "Vainilla",
  "Ron pasas",
  "Café",
] as const;

/** Gramos de helado en una bola. */
const BOLA = 80;

const helado = (sabor: (typeof SABORES)[number]) =>
  `Helado de ${sabor.toLowerCase()}`;

// --- Insumos ---------------------------------------------------------------
// Algunos empiezan por debajo del mínimo a propósito, para que la alerta de
// stock bajo se vea desde el primer ingreso al panel.
const BAJO_MINIMO = new Set(["Helado de guanábana", "Banano", "Barquillos"]);

export const INSUMOS: Insumo[] = [
  ...SABORES.map((s) => {
    const nombre = helado(s);
    return {
      nombre,
      unidad: "g" as const,
      tipo: "helado" as const,
      stock: BAJO_MINIMO.has(nombre) ? 700 : 5000,
      minimo: 1000,
      capacidad: 8000,
    };
  }),
  {
    nombre: "Fresa",
    tipo: "fruta",
    elemento: "fresa",
    unidad: "g",
    stock: 4000,
    minimo: 1000,
  },
  {
    nombre: "Durazno en almíbar",
    tipo: "fruta",
    unidad: "g",
    stock: 3000,
    minimo: 800,
  },
  { nombre: "Banano", tipo: "fruta", unidad: "g", stock: 600, minimo: 800 },
  { nombre: "Piña", tipo: "fruta", unidad: "g", stock: 3000, minimo: 800 },
  { nombre: "Papaya", tipo: "fruta", unidad: "g", stock: 3000, minimo: 800 },
  { nombre: "Mango", tipo: "fruta", unidad: "g", stock: 2500, minimo: 600 },
  { nombre: "Mora", tipo: "fruta", unidad: "g", stock: 2000, minimo: 500 },
  {
    nombre: "Crema chantilly",
    tipo: "lacteo",
    unidad: "g",
    stock: 3000,
    minimo: 800,
  },
  { nombre: "Leche", tipo: "lacteo", unidad: "ml", stock: 10000, minimo: 3000 },
  {
    nombre: "Queso rallado",
    tipo: "lacteo",
    unidad: "g",
    stock: 2500,
    minimo: 600,
  },
  {
    nombre: "Queso en lonchas",
    tipo: "lacteo",
    unidad: "g",
    stock: 2000,
    minimo: 500,
  },
  {
    nombre: "Salsa de mora",
    tipo: "topping",
    unidad: "ml",
    stock: 2000,
    minimo: 500,
  },
  {
    nombre: "Salsa de chocolate",
    tipo: "topping",
    unidad: "ml",
    stock: 2000,
    minimo: 500,
  },
  { nombre: "Nutella", tipo: "topping", unidad: "g", stock: 1000, minimo: 300 },
  { nombre: "Grageas", tipo: "topping", unidad: "g", stock: 800, minimo: 200 },
  {
    nombre: "Jarabe para granizado",
    tipo: "topping",
    unidad: "ml",
    stock: 3000,
    minimo: 800,
  },
  { nombre: "Hielo", tipo: "otro", unidad: "g", stock: 20000, minimo: 5000 },
  {
    nombre: "Café en grano",
    tipo: "cafeteria",
    unidad: "g",
    stock: 2000,
    minimo: 500,
  },
  {
    nombre: "Chocolate en polvo",
    tipo: "cafeteria",
    unidad: "g",
    stock: 1000,
    minimo: 300,
  },
  {
    nombre: "Barquillos",
    tipo: "empaque",
    unidad: "unidad",
    stock: 40,
    minimo: 50,
  },
  {
    nombre: "Conos",
    tipo: "empaque",
    unidad: "unidad",
    stock: 300,
    minimo: 80,
  },
  {
    nombre: "Canastas de galleta",
    tipo: "empaque",
    unidad: "unidad",
    stock: 100,
    minimo: 30,
  },
  {
    nombre: "Vasos",
    tipo: "empaque",
    unidad: "unidad",
    stock: 500,
    minimo: 100,
  },
  {
    nombre: "Paletas de fruta",
    tipo: "preparado",
    unidad: "unidad",
    stock: 120,
    minimo: 30,
  },
  {
    nombre: "Mezcla para crepes",
    tipo: "cocina",
    unidad: "ml",
    stock: 3000,
    minimo: 800,
  },
  {
    nombre: "Mezcla para waffles",
    tipo: "cocina",
    unidad: "ml",
    stock: 3000,
    minimo: 800,
  },
  {
    nombre: "Pan de molde",
    tipo: "cocina",
    unidad: "unidad",
    stock: 120,
    minimo: 30,
  },
  { nombre: "Jamón", tipo: "cocina", unidad: "g", stock: 2000, minimo: 500 },
  { nombre: "Huevos", tipo: "cocina", unidad: "unidad", stock: 90, minimo: 30 },
  { nombre: "Nachos", tipo: "cocina", unidad: "g", stock: 1500, minimo: 400 },
  {
    nombre: "Aceitunas",
    tipo: "cocina",
    unidad: "unidad",
    stock: 100,
    minimo: 30,
  },
  {
    nombre: "Humitas",
    tipo: "preparado",
    unidad: "unidad",
    stock: 40,
    minimo: 10,
  },
  {
    nombre: "Quimbolitos",
    tipo: "preparado",
    unidad: "unidad",
    stock: 40,
    minimo: 10,
  },
  {
    nombre: "Tamales lojanos",
    tipo: "preparado",
    unidad: "unidad",
    stock: 30,
    minimo: 10,
  },
  {
    nombre: "Arepas",
    tipo: "preparado",
    unidad: "unidad",
    stock: 30,
    minimo: 10,
  },
  {
    nombre: "Quesadillas",
    tipo: "preparado",
    unidad: "unidad",
    stock: 30,
    minimo: 10,
  },
];

// --- Catálogo --------------------------------------------------------------
export const CATEGORIAS: Categoria[] = [
  {
    slug: "copas",
    nombre: "Copas y helados",
    descripcion: "Las copas de siempre, armadas al momento con fruta fresca.",
    productos: [
      {
        slug: "copa-rosinelda",
        medio: "copa-rosinelda",
        nombre: "Copa Rosinelda",
        precio: 525,
        destacado: true,
        descripcion:
          "La de la casa. Fresa, mora y vainilla con durazno, papaya, crema y queso rallado.",
        receta: [
          [helado("Fresa"), BOLA],
          [helado("Mora"), BOLA],
          [helado("Vainilla"), BOLA],
          ["Durazno en almíbar", 60],
          ["Papaya", 40],
          ["Crema chantilly", 40],
          ["Queso rallado", 20],
          ["Salsa de mora", 20],
        ],
      },
      {
        slug: "copa-tropical",
        medio: "copa-tropical",
        nombre: "Copa Tropical",
        precio: 475,
        destacado: true,
        descripcion:
          "Mango y maracuyá con piña y papaya, crema y dos barquillos.",
        receta: [
          [helado("Mango"), BOLA],
          [helado("Maracuyá"), BOLA],
          ["Piña", 60],
          ["Papaya", 60],
          ["Crema chantilly", 40],
          ["Salsa de chocolate", 15],
          ["Barquillos", 2],
          ["Queso rallado", 15],
        ],
      },
      {
        slug: "copa-amor",
        medio: "copa-amor",
        nombre: "Copa Amor",
        precio: 450,
        descripcion:
          "Fresa y chocolate sobre fresas picadas, con salsa de chocolate.",
        receta: [
          [helado("Fresa"), BOLA],
          [helado("Chocolate"), BOLA],
          ["Fresa", 80],
          ["Salsa de chocolate", 20],
          ["Crema chantilly", 30],
          ["Barquillos", 2],
        ],
      },
      {
        slug: "copa-mix",
        medio: "copa-mix",
        nombre: "Copa Mix",
        precio: 450,
        descripcion: "Mora y coco con crema, fresa y queso rallado.",
        receta: [
          [helado("Mora"), BOLA],
          [helado("Coco"), BOLA],
          ["Crema chantilly", 40],
          ["Queso rallado", 20],
          ["Fresa", 30],
          ["Barquillos", 1],
        ],
      },
      {
        slug: "copa-frisky",
        medio: "copa-frisky",
        nombre: "Copa Frisky",
        precio: 450,
        descripcion: "Mora y vainilla con fresa, papaya, crema y queso.",
        receta: [
          [helado("Mora"), BOLA],
          [helado("Vainilla"), 60],
          ["Fresa", 60],
          ["Papaya", 40],
          ["Crema chantilly", 40],
          ["Queso rallado", 20],
        ],
      },
      {
        slug: "copa-payaso",
        medio: "copa-payaso",
        nombre: "Copa Payaso",
        precio: 325,
        descripcion:
          "Para los más pequeños: vainilla y chocolate con sombrero de cono y grageas.",
        receta: [
          [helado("Vainilla"), BOLA],
          [helado("Chocolate"), 60],
          ["Conos", 1],
          ["Grageas", 10],
          ["Salsa de chocolate", 20],
          ["Barquillos", 2],
        ],
      },
      {
        slug: "banana-split",
        medio: "banana-split",
        nombre: "Banana Split",
        precio: 525,
        destacado: true,
        descripcion:
          "Banano entero con tres bolas, crema, salsa de mora y queso rallado.",
        receta: [
          ["Banano", 120],
          [helado("Chocolate"), BOLA],
          [helado("Vainilla"), BOLA],
          [helado("Fresa"), BOLA],
          ["Crema chantilly", 40],
          ["Queso rallado", 20],
          ["Salsa de mora", 20],
          ["Fresa", 30],
        ],
      },
      {
        slug: "helados-de-palo",
        medio: "helados-de-palo",
        nombre: "Helado de palo",
        precio: 100,
        descripcion: "Paletas de fruta hechas en casa.",
        receta: [["Paletas de fruta", 1]],
      },
    ],
  },
  {
    slug: "sabores",
    nombre: "Sabores",
    descripcion: "Helados de fruta natural, por bola.",
    productos: SABORES.map((sabor) => ({
      slug: `bola-${sabor
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .replace(/\s+/g, "-")}`,
      nombre: `Bola de ${sabor.toLowerCase()}`,
      precio: 100,
      receta: [[helado(sabor), BOLA]] as Receta,
    })),
  },
  {
    slug: "conos",
    nombre: "Conos y vasos",
    descripcion: "Elige dónde va tu helado.",
    productos: [
      { slug: "cono", nombre: "Cono", precio: 25, receta: [["Conos", 1]] },
      {
        slug: "canasta",
        nombre: "Canasta de galleta",
        precio: 75,
        receta: [["Canastas de galleta", 1]],
      },
      { slug: "vasito", nombre: "Vasito", precio: 15, receta: [["Vasos", 1]] },
    ],
  },
  {
    slug: "toppings",
    nombre: "Toppings",
    descripcion: "Para ponerle más a cualquier helado.",
    productos: [
      {
        slug: "topping-queso",
        nombre: "Queso rallado",
        precio: 25,
        receta: [["Queso rallado", 20]],
      },
      {
        slug: "topping-salsa-mora",
        nombre: "Salsa de mora",
        precio: 30,
        receta: [["Salsa de mora", 20]],
      },
      {
        slug: "topping-salsa-chocolate",
        nombre: "Salsa de chocolate",
        precio: 30,
        receta: [["Salsa de chocolate", 20]],
      },
      {
        slug: "topping-crema",
        nombre: "Crema chantilly",
        precio: 40,
        receta: [["Crema chantilly", 40]],
      },
      {
        slug: "topping-grageas",
        nombre: "Grageas",
        precio: 25,
        receta: [["Grageas", 10]],
      },
      {
        slug: "topping-nutella",
        nombre: "Nutella",
        precio: 75,
        receta: [["Nutella", 20]],
      },
      {
        slug: "topping-barquillos",
        nombre: "Barquillos",
        precio: 25,
        receta: [["Barquillos", 2]],
      },
      {
        slug: "topping-fruta",
        nombre: "Fruta picada",
        precio: 50,
        receta: [["Fresa", 50]],
      },
    ],
  },
  {
    slug: "fruteria",
    nombre: "Frutería",
    descripcion: "Fruta fresca, picada al momento.",
    productos: [
      {
        slug: "fresas-con-crema",
        medio: "fresas-con-crema",
        nombre: "Fresas con crema",
        precio: 300,
        destacado: true,
        descripcion: "Fresas frescas con crema y queso rallado.",
        receta: [
          ["Fresa", 150],
          ["Crema chantilly", 60],
          ["Queso rallado", 15],
        ],
      },
      {
        slug: "duraznos-con-crema",
        medio: "duraznos-con-crema",
        nombre: "Duraznos con crema",
        precio: 300,
        descripcion: "Duraznos en almíbar con crema y una fresa encima.",
        receta: [
          ["Durazno en almíbar", 150],
          ["Crema chantilly", 60],
          ["Fresa", 20],
        ],
      },
      {
        slug: "ensalada-de-frutas",
        medio: "ensalada-de-frutas",
        nombre: "Ensalada de frutas",
        precio: 350,
        descripcion:
          "Papaya, piña, banano, mango y fresa con helado de fresa, crema y queso.",
        receta: [
          ["Papaya", 60],
          ["Piña", 60],
          ["Banano", 50],
          ["Fresa", 40],
          ["Mango", 40],
          [helado("Fresa"), BOLA],
          ["Crema chantilly", 40],
          ["Queso rallado", 20],
        ],
      },
    ],
  },
  {
    slug: "bebidas",
    nombre: "Bebidas frías",
    descripcion: "Granizados, frozen y jugos naturales.",
    productos: [
      {
        slug: "granizado-de-sabores",
        medio: "granizado-de-sabores",
        nombre: "Granizado de sabores",
        precio: 250,
        destacado: true,
        descripcion: "Hielo raspado con jarabe de sabores.",
        receta: [
          ["Hielo", 300],
          ["Jarabe para granizado", 60],
        ],
      },
      {
        slug: "granizado-natural",
        medio: "granizado-natural",
        nombre: "Granizado natural",
        precio: 275,
        descripcion:
          "Hielo raspado con fruta natural, helado de maracuyá y crema.",
        receta: [
          ["Hielo", 250],
          ["Fresa", 60],
          ["Mango", 40],
          [helado("Maracuyá"), 60],
          ["Crema chantilly", 20],
        ],
      },
      {
        slug: "frozen-de-sabores",
        medio: "frozen-de-sabores",
        nombre: "Frozen de sabores",
        precio: 325,
        descripcion: "Helado batido con leche, crema y salsa de chocolate.",
        receta: [
          [helado("Chocolate"), 120],
          ["Leche", 150],
          ["Crema chantilly", 30],
          ["Salsa de chocolate", 20],
        ],
      },
      {
        slug: "jugo-de-mora",
        nombre: "Jugo de mora",
        precio: 200,
        receta: [
          ["Mora", 150],
          ["Hielo", 100],
        ],
      },
      {
        slug: "batido-de-fresa",
        nombre: "Batido de fresa",
        precio: 250,
        receta: [
          ["Leche", 200],
          ["Fresa", 100],
          [helado("Vainilla"), 60],
        ],
      },
    ],
  },
  {
    slug: "cafeteria",
    nombre: "Cafetería",
    descripcion: "Café de grano, frío o caliente.",
    productos: [
      {
        slug: "affogato",
        medio: "affogato",
        nombre: "Affogato",
        precio: 250,
        descripcion: "Una bola de vainilla bañada en espresso.",
        receta: [
          [helado("Vainilla"), BOLA],
          ["Café en grano", 18],
        ],
      },
      {
        slug: "latte-frio",
        medio: "latte-frio",
        nombre: "Latte frío",
        precio: 275,
        receta: [
          ["Café en grano", 18],
          ["Leche", 200],
          ["Hielo", 100],
        ],
      },
      {
        slug: "mocaccino",
        medio: "mocaccino",
        nombre: "Mocaccino",
        precio: 300,
        receta: [
          ["Café en grano", 18],
          ["Leche", 180],
          ["Chocolate en polvo", 15],
          ["Crema chantilly", 30],
        ],
      },
      {
        slug: "capuchino",
        nombre: "Capuchino",
        precio: 225,
        receta: [
          ["Café en grano", 18],
          ["Leche", 150],
          ["Chocolate en polvo", 3],
        ],
      },
      {
        slug: "cafe-pasado",
        nombre: "Café pasado",
        precio: 150,
        receta: [["Café en grano", 15]],
      },
    ],
  },
  {
    slug: "dulces",
    nombre: "Crepes y waffles",
    descripcion: "Recién hechos, con fruta y helado.",
    productos: [
      {
        slug: "crepes",
        medio: "crepes",
        nombre: "Crepe con fresas",
        precio: 425,
        descripcion:
          "Crepe con fresas, helado de vainilla y salsa de chocolate.",
        receta: [
          ["Mezcla para crepes", 150],
          ["Fresa", 80],
          [helado("Vainilla"), BOLA],
          ["Salsa de chocolate", 20],
          ["Crema chantilly", 20],
        ],
      },
      {
        slug: "waffles",
        medio: "waffles",
        nombre: "Waffle con frutas",
        precio: 450,
        destacado: true,
        descripcion:
          "Waffle con fresa, banano, helado de vainilla y salsa de mora.",
        receta: [
          ["Mezcla para waffles", 180],
          ["Fresa", 50],
          ["Banano", 50],
          [helado("Vainilla"), BOLA],
          ["Salsa de mora", 15],
        ],
      },
    ],
  },
  {
    slug: "para-comer",
    nombre: "Sánduches y desayunos",
    descripcion: "Para cuando el antojo es de sal.",
    productos: [
      {
        slug: "sanduches",
        medio: "sanduches",
        nombre: "Sánduche de jamón y queso",
        precio: 350,
        descripcion: "Pan tostado, jamón, queso y nachos.",
        receta: [
          ["Pan de molde", 3],
          ["Jamón", 60],
          ["Queso en lonchas", 40],
          ["Nachos", 40],
          ["Aceitunas", 2],
        ],
      },
      {
        slug: "desayuno",
        medio: "desayuno",
        nombre: "Desayuno completo",
        precio: 450,
        descripcion: "Huevos revueltos, pan, café con leche y jugo de mango.",
        receta: [
          ["Huevos", 2],
          ["Pan de molde", 2],
          ["Café en grano", 15],
          ["Leche", 100],
          ["Mango", 100],
        ],
      },
    ],
  },
  {
    slug: "tradicional",
    nombre: "De la tradición",
    descripcion: "Lo de siempre en Imbabura.",
    productos: [
      {
        slug: "humita",
        nombre: "Humita",
        precio: 175,
        receta: [["Humitas", 1]],
      },
      {
        slug: "quimbolito",
        nombre: "Quimbolito",
        precio: 150,
        receta: [["Quimbolitos", 1]],
      },
      {
        slug: "tamal-lojano",
        nombre: "Tamal lojano",
        precio: 200,
        receta: [["Tamales lojanos", 1]],
      },
      { slug: "arepa", nombre: "Arepa", precio: 200, receta: [["Arepas", 1]] },
      {
        slug: "quesadilla",
        nombre: "Quesadilla",
        precio: 125,
        receta: [["Quesadillas", 1]],
      },
    ],
  },
];

// --- Usuarios de demostración ---------------------------------------------
// Las credenciales se publican en el README para el jurado.
/**
 * Lugares donde se abre una cuenta que se cobra al final: las mesas,
 * la barra y la terraza. Son datos de ejemplo; se cambian en la base.
 */
export const MESAS = [
  { nombre: "Mesa 1", capacidad: 4 },
  { nombre: "Mesa 2", capacidad: 4 },
  { nombre: "Mesa 3", capacidad: 4 },
  { nombre: "Mesa 4", capacidad: 4 },
  { nombre: "Mesa 5", capacidad: 2 },
  { nombre: "Mesa 6", capacidad: 2 },
  // Las grandes se pueden dividir en dos de 4 cuando hace falta.
  { nombre: "Mesa 7", capacidad: 8 },
  { nombre: "Mesa 8", capacidad: 8 },
  { nombre: "Barra", capacidad: 6 },
  { nombre: "Terraza", capacidad: 6 },
];

export const USUARIOS = [
  {
    nombre: "Administración Rosinelda",
    correo: "admin@rosinelda.test",
    /** Dibujo de perfil (ver components/usuarios/avatar). */
    avatar: "copa",
    contrasena: "Admin-Rosinelda-2026",
    rol: "admin" as const,
  },
  {
    nombre: "Mayra Andrade",
    correo: "caja@rosinelda.test",
    avatar: "cono-fresa",
    contrasena: "Caja-Rosinelda-2026",
    rol: "cajero" as const,
  },
  {
    nombre: "Luis Cevallos",
    correo: "caja2@rosinelda.test",
    avatar: "cafe",
    contrasena: "Caja2-Rosinelda-2026",
    rol: "cajero" as const,
  },
];

// --- Clientes ficticios ------------------------------------------------------
export const CLIENTES = [
  {
    tipo: "cedula" as const,
    identificacion: "1000000001",
    nombre: "María Fernanda Andrade",
  },
  {
    tipo: "cedula" as const,
    identificacion: "1000000002",
    nombre: "Luis Alberto Pozo",
  },
  {
    tipo: "ruc" as const,
    identificacion: "1000000003001",
    nombre: "Eventos del Norte (demo)",
  },
];

// --- Datos del local -----------------------------------------------------------
export const AJUSTES = {
  nombre: "Rosinelda",
  eslogan: "El placer de saborear",
  direccion: "Bartolomé García 345 y Av. Teodoro Gómez",
  referencia: "Sector Yacucalle",
  ciudad: "Ibarra",
  telefono: "06 264 0108",
  whatsapp: "593992579079",
  horario: "Todos los días, de 09:00 a 19:45",
  mapaConsulta:
    "Rosinelda, Bartolomé García 345 y Av. Teodoro Gómez, Ibarra, Ecuador",
  // Esquina de Bartolomé García y Av. Teodoro Gómez de la Torre según
  // OpenStreetMap (nodo donde se cruzan las dos calles).
  latitud: 0.34246,
  longitud: -78.12092,
  facebookUrl: "https://www.facebook.com/rosineldaec",
  instagramUrl: "https://www.instagram.com/rosinelda_ec/",
  ivaBp: 1500,
  razonSocial: "Rosinelda (comprobante de demostración)",
  ruc: "1099999999001",
};

// --- Promociones -----------------------------------------------------------
export const PROMOCIONES: {
  titulo: string;
  descripcion: string;
  etiqueta: string;
  producto: string;
  tipo: "precio" | "porcentaje";
  precioPromo?: number;
  descuentoBp?: number;
  /** «0,6»; sin días = todos. */
  dias?: string;
}[] = [
  {
    titulo: "Martes de Copa Amor",
    descripcion: "Todos los martes, la Copa Amor a precio especial.",
    etiqueta: "Martes",
    producto: "copa-amor",
    tipo: "precio",
    precioPromo: 375,
    dias: "2",
  },
  {
    titulo: "Tarde de fresas",
    descripcion: "De lunes a viernes, fresas con crema con 15 % menos.",
    etiqueta: "−15 %",
    producto: "fresas-con-crema",
    tipo: "porcentaje",
    descuentoBp: 1500,
    dias: "1,2,3,4,5",
  },
  {
    titulo: "Domingo familiar",
    descripcion: "Copa Payaso para los pequeños a precio de domingo.",
    etiqueta: "Domingos",
    producto: "copa-payaso",
    tipo: "precio",
    precioPromo: 275,
    dias: "0",
  },
];

// --- Publicaciones de redes ------------------------------------------------
// Imagen = arte de redes de la marca; enlace = página de Facebook del local.
export const PUBLICACIONES = [
  { medio: "copa-rosinelda", texto: "La Copa Rosinelda, la de la casa." },
  {
    medio: "granizado-de-sabores",
    texto: "Para el calor de Ibarra, un granizado de sabores.",
  },
  { medio: "waffles", texto: "Waffles recién hechos con fruta y helado." },
  { medio: "mocaccino", texto: "Tarde de mocaccino." },
];

/**
 * Cuentas para transferencias. Números inventados: administración pone
 * las reales desde Ajustes.
 */
/** Puntos de cobro del local (administración puede agregar o quitar). */
export const CAJAS = ["Caja 1", "Caja 2"];

export const CUENTAS_BANCARIAS = [
  {
    banco: "pichincha",
    tipo: "ahorros",
    numero: "2201234567",
    titular: "Rosinelda (demostración)",
    identificacion: "1099999999001",
    correo: "pagos@rosinelda.test",
  },
  {
    banco: "atuntaqui",
    tipo: "corriente",
    numero: "4010098765",
    titular: "Rosinelda (demostración)",
    identificacion: "1099999999001",
    correo: null,
  },
] as const;
