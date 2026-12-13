/**
 * El Informe en PDF: un documento para leer o llevar a una reunión, no una
 * captura de la pantalla. Portada con lo más importante, y una sección
 * por tema (ventas, productos, dónde se pierde plata, cajas y personas,
 * bodega), cada una con sus gráficas y la explicación de qué significa
 * cada cifra y qué hacer con ella.
 */
import {
  Document,
  G,
  Line,
  Page,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ReactNode } from "react";
import type { AnalisisDelNegocio } from "@/datos/analisis";
import type {
  insumosBajos,
  masVendidos,
  PuntoSerie,
  TotalesDeVentas,
  ventasPorCaja,
  ventasPorCajero,
} from "@/datos/resumen";
import type { diferenciasDeCaja } from "@/datos/revision";
import { formatearDolares } from "@/lib/dinero";

const C = {
  fucsia: "#b5135f",
  fucsiaClaro: "#fbe7f0",
  chocolate: "#3d1c0c",
  gris: "#7a6457",
  linea: "#eadfd2",
  crema: "#fdf6ec",
  papel: "#fffdf9",
  verde: "#1f7a4d",
  rojo: "#c62828",
  amarillo: "#f2c230",
  anterior: "#d9c7b4",
};

const s = StyleSheet.create({
  pagina: {
    paddingTop: 54,
    paddingBottom: 54,
    paddingHorizontal: 44,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: C.chocolate,
    backgroundColor: C.papel,
    lineHeight: 1.45,
  },
  cabecera: {
    position: "absolute",
    top: 22,
    left: 44,
    right: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: C.gris,
    borderBottomWidth: 0.5,
    borderBottomColor: C.linea,
    paddingBottom: 6,
  },
  pie: {
    position: "absolute",
    bottom: 22,
    left: 44,
    right: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: C.gris,
  },
  h1: {
    fontFamily: "Helvetica-Bold",
    fontSize: 22,
    lineHeight: 1.2,
    marginBottom: 6,
  },
  h2: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    lineHeight: 1.25,
    marginTop: 14,
    marginBottom: 4,
  },
  numero: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: C.fucsia,
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  texto: { color: C.chocolate },
  ayuda: { color: C.gris, fontSize: 9 },
  explica: {
    backgroundColor: C.crema,
    borderLeftWidth: 3,
    borderLeftColor: C.fucsia,
    padding: 8,
    marginTop: 6,
    marginBottom: 6,
    fontSize: 9,
  },
  filaCifras: { flexDirection: "row", gap: 8, marginTop: 8 },
  cifra: {
    flex: 1,
    borderWidth: 0.5,
    borderColor: C.linea,
    borderRadius: 6,
    padding: 8,
  },
  cifraValor: {
    fontFamily: "Helvetica-Bold",
    fontSize: 15,
    lineHeight: 1.2,
    marginTop: 2,
    marginBottom: 2,
  },
  tabla: { marginTop: 6 },
  filaTabla: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: C.linea,
    paddingVertical: 4,
  },
  encabezadoTabla: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: C.chocolate,
    paddingBottom: 3,
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
  },
});

const dolares = formatearDolares;
const pct = (n: number | null) =>
  n === null ? "—" : `${Math.round(n * 100)} %`;
const DIA = new Intl.DateTimeFormat("es-EC", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Guayaquil",
});
const HORA = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});
const FECHA_CORTA = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  timeZone: "America/Guayaquil",
});

const FORMA_PAGO = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
} as const;

const MOTIVO: Record<string, string> = {
  vencido: "Se venció",
  danado: "Se dañó",
  preparacion: "Error al preparar",
  cortesia: "Cortesías",
  personal: "Consumo del personal",
  otro: "Otro motivo",
};

export type DatosInforme = {
  local: string;
  periodo: string;
  desde: Date;
  hasta: Date;
  comparacion: string;
  generadoEn: Date;
  generadoPor: string;
  porHora: boolean;
  totales: TotalesDeVentas;
  anterior: TotalesDeVentas;
  serie: PuntoSerie[];
  serieAnterior: PuntoSerie[];
  top: Awaited<ReturnType<typeof masVendidos>>;
  cajeros: Awaited<ReturnType<typeof ventasPorCajero>>;
  porCaja: Awaited<ReturnType<typeof ventasPorCaja>>;
  bajos: Awaited<ReturnType<typeof insumosBajos>>;
  diferencias: Awaited<ReturnType<typeof diferenciasDeCaja>>;
  analisis: AnalisisDelNegocio;
};

// ── Piezas ──────────────────────────────────────────────────────────────

function Marco({ d, children }: { d: DatosInforme; children: ReactNode }) {
  return (
    <Page size="A4" style={s.pagina}>
      <View style={s.cabecera} fixed>
        <Text>
          {d.local} · Informe de {d.periodo.toLowerCase()}
        </Text>
        <Text>{rangoTexto(d)}</Text>
      </View>
      {children}
      <View style={s.pie} fixed>
        <Text>
          Generado el {DIA.format(d.generadoEn)} a las{" "}
          {HORA.format(d.generadoEn)} por {d.generadoPor}
        </Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Página ${pageNumber} de ${totalPages}`
          }
        />
      </View>
    </Page>
  );
}

function rangoTexto(d: DatosInforme) {
  const fin = new Date(d.hasta.getTime() - 1);
  const a = FECHA_CORTA.format(d.desde);
  const b = FECHA_CORTA.format(fin);
  return a === b ? a : `${a} al ${b}`;
}

function Titulo({ n, children }: { n: number; children: ReactNode }) {
  return (
    <View wrap={false}>
      <Text style={s.numero}>SECCIÓN {n}</Text>
      <Text style={s.h1}>{children}</Text>
    </View>
  );
}

function Explica({ children }: { children: ReactNode }) {
  return (
    <View style={s.explica} wrap={false}>
      <Text>{children}</Text>
    </View>
  );
}

function Cifra({
  nombre,
  valor,
  nota,
  color,
}: {
  nombre: string;
  valor: string;
  nota?: string;
  color?: string;
}) {
  return (
    <View style={s.cifra}>
      <Text style={s.ayuda}>{nombre}</Text>
      <Text style={[s.cifraValor, color ? { color } : {}]}>{valor}</Text>
      {nota && <Text style={[s.ayuda, { fontSize: 8 }]}>{nota}</Text>}
    </View>
  );
}

type Columna<T> = {
  titulo: string;
  ancho: number;
  valor: (f: T) => string;
  derecha?: boolean;
};

function Tabla<T>({
  columnas,
  filas,
  vacio,
}: {
  columnas: Columna<T>[];
  filas: T[];
  vacio: string;
}) {
  if (filas.length === 0) return <Text style={s.ayuda}>{vacio}</Text>;
  return (
    <View style={s.tabla}>
      <View style={s.encabezadoTabla} fixed>
        {columnas.map((c) => (
          <Text
            key={c.titulo}
            style={{ flex: c.ancho, textAlign: c.derecha ? "right" : "left" }}
          >
            {c.titulo}
          </Text>
        ))}
      </View>
      {filas.map((f, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: filas de una tabla fija.
        <View key={i} style={s.filaTabla} wrap={false}>
          {columnas.map((c) => (
            <Text
              key={c.titulo}
              style={{
                flex: c.ancho,
                textAlign: c.derecha ? "right" : "left",
                fontSize: 9,
              }}
            >
              {c.valor(f)}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Barras verticales: lo vendido en cada hora o día, y el periodo anterior. */
function GraficoSerie({
  serie,
  anterior,
  porHora,
}: {
  serie: PuntoSerie[];
  anterior: PuntoSerie[];
  porHora: boolean;
}) {
  // En un día, solo las horas con movimiento (de la primera a la última).
  let puntos = serie;
  let antes = anterior;
  if (porHora) {
    const con = serie
      .map((p, i) =>
        p.totalCentavos > 0 || (anterior[i]?.totalCentavos ?? 0) > 0 ? i : -1,
      )
      .filter((i) => i >= 0);
    const a = Math.max(0, (con[0] ?? 9) - 1);
    const b = Math.min(23, (con.at(-1) ?? 20) + 1);
    puntos = serie.slice(a, b + 1);
    antes = anterior.slice(a, b + 1);
  }
  const W = 507;
  const H = 150;
  const base = H - 18;
  const max = Math.max(
    1,
    ...puntos.map((p) => p.totalCentavos),
    ...antes.map((p) => p.totalCentavos),
  );
  const paso = W / Math.max(1, puntos.length);
  const ancho = Math.min(22, paso * 0.6);
  const cadaEtiqueta = Math.ceil(puntos.length / 14);
  return (
    <View wrap={false}>
      <Svg width={W} height={H}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <Line
            key={f}
            x1={0}
            x2={W}
            y1={base - (base - 6) * f}
            y2={base - (base - 6) * f}
            stroke={C.linea}
            strokeWidth={0.5}
          />
        ))}
        {puntos.map((p, i) => {
          const x = i * paso + (paso - ancho) / 2;
          const h = ((base - 6) * p.totalCentavos) / max;
          const hAntes = ((base - 6) * (antes[i]?.totalCentavos ?? 0)) / max;
          return (
            <G key={p.clave}>
              <Rect
                x={x}
                y={base - h}
                width={ancho}
                height={Math.max(h, 0.5)}
                fill={C.fucsia}
              />
              {hAntes > 0 && (
                <Line
                  x1={x - 2}
                  x2={x + ancho + 2}
                  y1={base - hAntes}
                  y2={base - hAntes}
                  stroke={C.chocolate}
                  strokeWidth={1.5}
                />
              )}
              {i % cadaEtiqueta === 0 && (
                <Text
                  x={x + ancho / 2}
                  y={H - 4}
                  style={{ fontSize: 7, fill: C.gris }}
                  textAnchor="middle"
                >
                  {p.etiqueta}
                </Text>
              )}
            </G>
          );
        })}
        <Line
          x1={0}
          x2={W}
          y1={base}
          y2={base}
          stroke={C.gris}
          strokeWidth={0.7}
        />
      </Svg>
      <View style={{ flexDirection: "row", gap: 14, marginTop: 4 }}>
        <Leyenda color={C.fucsia} texto="Este periodo" />
        <Leyenda color={C.chocolate} texto="Periodo anterior (raya)" raya />
        <Text style={[s.ayuda, { fontSize: 8 }]}>
          Máximo de la escala: {dolares(max)}
        </Text>
      </View>
    </View>
  );
}

function Leyenda({
  color,
  texto,
  raya = false,
}: {
  color: string;
  texto: string;
  raya?: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <View
        style={{
          width: 10,
          height: raya ? 2 : 8,
          backgroundColor: color,
        }}
      />
      <Text style={[s.ayuda, { fontSize: 8 }]}>{texto}</Text>
    </View>
  );
}

/** Barras horizontales con su nombre y su valor. */
function Barras({
  filas,
  color = C.fucsia,
  formato = dolares,
}: {
  filas: { nombre: string; valor: number; nota?: string }[];
  color?: string;
  formato?: (n: number) => string;
}) {
  const max = Math.max(1, ...filas.map((f) => f.valor));
  return (
    <View style={{ marginTop: 6, gap: 4 }}>
      {filas.map((f) => (
        <View
          key={f.nombre}
          style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
          wrap={false}
        >
          <Text style={{ width: 150, fontSize: 9 }}>{f.nombre}</Text>
          <View style={{ flex: 1, height: 10, backgroundColor: C.crema }}>
            <View
              style={{
                width: `${Math.max(1, (f.valor / max) * 100)}%`,
                height: 10,
                backgroundColor: color,
              }}
            />
          </View>
          <Text style={{ width: 90, fontSize: 9, textAlign: "right" }}>
            {formato(f.valor)}
            {f.nota ? ` · ${f.nota}` : ""}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Viñeta({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, marginTop: 3 }} wrap={false}>
      <Text style={{ color: C.fucsia }}>•</Text>
      <Text style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

// ── Cálculos para el texto ──────────────────────────────────────────────

function variacion(a: number, b: number) {
  if (b <= 0) return null;
  return (a - b) / b;
}

function frase(v: number | null, cosa: string, comparacion: string) {
  if (v === null)
    return `No hay con qué comparar ${cosa.toLowerCase()}: ${comparacion} no hubo ventas.`;
  const n = Math.abs(Math.round(v * 100));
  if (n === 0) return `${cosa} quedó igual que ${comparacion}.`;
  return `${cosa} ${v > 0 ? "subió" : "bajó"} ${n} % frente a ${comparacion}.`;
}

/** Todo lo que se fue sin convertirse en venta, de mayor a menor. */
function perdidas(d: DatosInforme) {
  const a = d.analisis.resumen;
  return [
    {
      nombre: "Faltantes de caja",
      valor: d.diferencias.faltanteCentavos,
      explica:
        "Dinero que faltó al contar la caja al cierre, frente a lo que el sistema esperaba. Parte puede descontarse a quien cerró; el resto lo pone el local.",
      hacer:
        "Revisar cada cierre con descuadre, contar el fondo al abrir y no dejar la caja sola.",
    },
    {
      nombre: "Inventario sin explicar",
      valor: a.sinExplicarCentavos,
      explica:
        "Ingredientes que salieron de bodega sin una venta ni una merma registrada: la diferencia entre lo que debería haber según las ventas y lo que se contó.",
      hacer:
        "Contar la bodega cada semana y registrar toda merma (lo que se daña, se vence o se regala).",
    },
    {
      nombre: "Mermas registradas",
      valor: a.mermaCentavos,
      explica:
        "Lo que se botó o se usó sin vender, registrado en Bodega: vencidos, dañados, errores al preparar, cortesías y consumo del personal.",
      hacer:
        "Mirar el motivo más grande (abajo) y atacar ese primero: comprar menos si se vence, revisar la receta si se daña al preparar.",
    },
    {
      nombre: "Ventas anuladas",
      valor: d.totales.anuladas.totalCentavos,
      explica:
        "Cobros que se hicieron y luego se anularon. No siempre es una pérdida, pero muchas anulaciones de una misma persona merecen una revisión.",
      hacer:
        "Pedir siempre el motivo de la anulación y revisar quién anula más (sección 4).",
    },
    {
      nombre: "Vencido en bodega",
      valor: a.vencidoEnBodegaCentavos,
      explica:
        "Lotes que ya pasaron su fecha y siguen en bodega: plata que ya no se va a recuperar.",
      hacer:
        "Sacarlos y registrarlos como merma; comprar en cantidades que alcancen a usarse.",
    },
  ].sort((x, y) => y.valor - x.valor);
}

// ── Documento ───────────────────────────────────────────────────────────

export function InformePdf({ d }: { d: DatosInforme }) {
  const t = d.totales;
  const vVentas = variacion(t.totalCentavos, d.anterior.totalCentavos);
  const vTicket = variacion(
    t.ticketPromedioCentavos,
    d.anterior.ticketPromedioCentavos,
  );
  const fugas = perdidas(d);
  const totalPerdido = fugas.reduce((s2, f) => s2 + f.valor, 0);
  const mayorFuga = fugas[0];
  const estrella = d.top[0];
  const pagos = t.porMetodo.filter((m) => m.totalCentavos > 0);
  const totalPagos = pagos.reduce((s2, m) => s2 + m.totalCentavos, 0) || 1;
  const menu = d.analisis.menu.items;
  const clases = {
    estrella: menu.filter((m) => m.clase === "estrella"),
    popular: menu.filter((m) => m.clase === "popular"),
    rentable: menu.filter((m) => m.clase === "rentable"),
    revisar: menu.filter((m) => m.clase === "revisar" && m.vendidos > 0),
  };
  const mejorHora = d.porHora
    ? [...d.serie].sort((a, b) => b.totalCentavos - a.totalCentavos)[0]
    : null;
  const mejorDia = !d.porHora
    ? [...d.serie].sort((a, b) => b.totalCentavos - a.totalCentavos)[0]
    : null;

  return (
    <Document
      title={`Informe ${d.periodo} · ${d.local}`}
      author={d.generadoPor}
      subject="Informe de ventas y pérdidas"
      language="es"
    >
      {/* Portada y resumen */}
      <Page size="A4" style={[s.pagina, { paddingTop: 0 }]}>
        <View
          style={{
            backgroundColor: C.fucsia,
            marginHorizontal: -44,
            paddingHorizontal: 44,
            paddingTop: 70,
            paddingBottom: 34,
            color: "#fff",
          }}
        >
          <Text style={{ fontSize: 10, letterSpacing: 2 }}>
            {d.local.toUpperCase()} · IBARRA
          </Text>
          <Text
            style={{
              fontFamily: "Helvetica-Bold",
              fontSize: 34,
              lineHeight: 1.15,
              marginTop: 10,
            }}
          >
            Informe de {d.periodo.toLowerCase()}
          </Text>
          <Text style={{ fontSize: 12, marginTop: 6 }}>{rangoTexto(d)}</Text>
        </View>

        <Text style={[s.h2, { marginTop: 22 }]}>Lo más importante</Text>
        <View style={s.filaCifras}>
          <Cifra
            nombre="Vendido"
            valor={dolares(t.totalCentavos)}
            nota={
              vVentas === null
                ? "Sin comparación"
                : `${vVentas >= 0 ? "+" : "−"}${Math.abs(Math.round(vVentas * 100))} % vs ${d.comparacion}`
            }
          />
          <Cifra
            nombre="Ventas"
            valor={String(t.ventas)}
            nota="Cobros completados"
          />
          <Cifra
            nombre="Ticket promedio"
            valor={dolares(t.ticketPromedioCentavos)}
            nota="Lo que gasta cada cliente"
          />
          <Cifra
            nombre="Se fue sin vender"
            valor={dolares(totalPerdido)}
            nota="Ver sección 3"
            color={totalPerdido > 0 ? C.rojo : C.verde}
          />
        </View>

        <Text style={s.h2}>En pocas palabras</Text>
        <Viñeta>{frase(vVentas, "Lo vendido", d.comparacion)}</Viñeta>
        <Viñeta>{frase(vTicket, "El ticket promedio", d.comparacion)}</Viñeta>
        {estrella && (
          <Viñeta>
            Lo que más salió fue {estrella.nombre}: {estrella.unidades}{" "}
            unidades, {dolares(estrella.totalCentavos)}.
          </Viñeta>
        )}
        {mejorHora && mejorHora.totalCentavos > 0 && (
          <Viñeta>
            La hora más fuerte fue la de las {mejorHora.etiqueta} (
            {dolares(mejorHora.totalCentavos)}): asegura personal y producto a
            esa hora.
          </Viñeta>
        )}
        {mejorDia && mejorDia.totalCentavos > 0 && (
          <Viñeta>
            El mejor día fue {mejorDia.etiqueta} (
            {dolares(mejorDia.totalCentavos)}).
          </Viñeta>
        )}
        {mayorFuga && mayorFuga.valor > 0 ? (
          <Viñeta>
            Donde más plata se fue: {mayorFuga.nombre.toLowerCase()} (
            {dolares(mayorFuga.valor)}). {mayorFuga.hacer}
          </Viñeta>
        ) : (
          <Viñeta>No se registraron pérdidas en este periodo.</Viñeta>
        )}
        {d.bajos.total > 0 && (
          <Viñeta>
            {d.bajos.total} ingrediente{d.bajos.total === 1 ? "" : "s"} en el
            mínimo o agotado{d.bajos.total === 1 ? "" : "s"}: ver sección 5.
          </Viñeta>
        )}

        <Text style={s.h2}>Cómo leer este informe</Text>
        <Text style={s.ayuda}>
          Cada sección trae sus cifras, una gráfica cuando ayuda y un recuadro
          que explica qué significa y qué se puede hacer. Los montos son en
          dólares, con IVA, y cuentan solo las ventas completadas (las anuladas
          van aparte). La comparación es con {d.comparacion}, para comparar
          parejo.
        </Text>
        <View style={{ marginTop: 10, gap: 2 }}>
          {[
            "1. Ventas: cuánto, cuándo y cómo pagaron",
            "2. Productos: qué se vende y cuánto deja",
            "3. Dónde se pierde plata",
            "4. Cajas y personas",
            "5. Bodega: qué falta y qué comprar",
            "6. Cómo se calcula",
          ].map((x) => (
            <Text key={x} style={{ fontSize: 9 }}>
              {x}
            </Text>
          ))}
        </View>
        <View style={s.pie} fixed>
          <Text>
            Generado el {DIA.format(d.generadoEn)} a las{" "}
            {HORA.format(d.generadoEn)} por {d.generadoPor}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Página ${pageNumber} de ${totalPages}`
            }
          />
        </View>
      </Page>

      {/* 1. Ventas */}
      <Marco d={d}>
        <Titulo n={1}>Ventas</Titulo>
        <View style={s.filaCifras}>
          <Cifra nombre="Vendido" valor={dolares(t.totalCentavos)} />
          <Cifra nombre="Ventas" valor={String(t.ventas)} />
          <Cifra
            nombre="Ticket promedio"
            valor={dolares(t.ticketPromedioCentavos)}
          />
          <Cifra nombre="IVA incluido" valor={dolares(t.ivaCentavos)} />
        </View>
        <Explica>
          «Vendido» es la suma de lo cobrado. El ticket promedio es lo vendido
          dividido para el número de ventas: si sube, cada cliente está llevando
          más (combos, toppings, bebidas).{" "}
          {frase(vVentas, "Lo vendido", d.comparacion)}
        </Explica>

        <Text style={s.h2}>
          {d.porHora ? "Ventas por hora" : "Ventas por día"}
        </Text>
        <GraficoSerie
          serie={d.serie}
          anterior={d.serieAnterior}
          porHora={d.porHora}
        />
        <Explica>
          Cada barra es lo vendido en {d.porHora ? "esa hora" : "ese día"}; la
          raya oscura es lo que se vendió en el mismo momento del periodo
          anterior. Si la barra queda por debajo de la raya, ese momento vendió
          menos que antes. Sirve para decidir horarios del personal, cuándo
          preparar y cuándo lanzar una promoción.
        </Explica>

        <Text style={s.h2}>Cómo pagaron</Text>
        <Barras
          filas={pagos.map((m) => ({
            nombre: FORMA_PAGO[m.metodo as keyof typeof FORMA_PAGO] ?? m.metodo,
            valor: m.totalCentavos,
            nota: `${Math.round((m.totalCentavos / totalPagos) * 100)} %`,
          }))}
        />
        <Explica>
          El efectivo es lo que debe estar en las cajas al cierre; tarjeta y
          transferencia llegan al banco. Si una forma de pago sube mucho de un
          periodo a otro, conviene revisar que las transferencias estén
          realmente acreditadas.
        </Explica>

        {(t.descuentosCentavos > 0 || t.ahorroPromocionesCentavos > 0) && (
          <>
            <Text style={s.h2}>Descuentos y promociones</Text>
            <View style={s.filaCifras}>
              <Cifra
                nombre="Descuentos a mano"
                valor={dolares(t.descuentosCentavos)}
              />
              <Cifra
                nombre="Ahorro de los clientes por promociones"
                valor={dolares(t.ahorroPromocionesCentavos)}
              />
            </View>
            <Explica>
              Es lo que se dejó de cobrar a propósito. No es una pérdida si la
              promoción trajo más ventas: compáralo con el aumento de lo
              vendido.
            </Explica>
          </>
        )}
      </Marco>

      {/* 2. Productos */}
      <Marco d={d}>
        <Titulo n={2}>Productos</Titulo>
        <Text style={s.h2}>Lo más vendido</Text>
        <Barras
          filas={[...d.top]
            .sort((a, b) => b.totalCentavos - a.totalCentavos)
            .slice(0, 10)
            .map((p) => ({
              nombre: p.nombre,
              valor: p.totalCentavos,
              nota: `${p.unidades} u.`,
            }))}
        />
        <Explica>
          Los 10 productos que más plata trajeron en el periodo, con las
          unidades vendidas. Son los que no pueden faltar: revisa que sus
          ingredientes estén siempre sobre el mínimo.
        </Explica>

        <Text style={s.h2}>Cuánto deja cada producto</Text>
        <Text style={s.ayuda}>
          Cruzamos cuánto se vende con cuánto deja cada unidad (precio sin IVA
          menos lo que cuesta su receta). Margen promedio:{" "}
          {dolares(Math.round(d.analisis.menu.margenPromedio))} por unidad.
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
            marginTop: 8,
          }}
        >
          {(
            [
              [
                "Estrellas",
                "Se venden mucho y dejan buen margen. Cuidarlas.",
                clases.estrella,
                C.verde,
              ],
              [
                "Populares de poco margen",
                "Se venden mucho pero dejan poco. Revisar receta o subir un poco el precio.",
                clases.popular,
                C.amarillo,
              ],
              [
                "Rentables de poca venta",
                "Dejan buen margen pero se piden poco. Promocionarlas.",
                clases.rentable,
                C.fucsia,
              ],
              [
                "Por revisar",
                "Se venden poco y dejan poco. ¿Cambiarlas o sacarlas?",
                clases.revisar,
                C.rojo,
              ],
            ] as const
          ).map(([titulo, ayuda, lista, color]) => (
            <View
              key={titulo}
              style={{
                width: "48.5%",
                borderTopWidth: 3,
                borderTopColor: color,
                backgroundColor: C.crema,
                padding: 8,
              }}
              wrap={false}
            >
              <Text style={{ fontFamily: "Helvetica-Bold" }}>
                {titulo}: {lista.length}
              </Text>
              <Text style={[s.ayuda, { fontSize: 8, marginBottom: 4 }]}>
                {ayuda}
              </Text>
              {lista.slice(0, 6).map((m) => (
                <Text key={m.id} style={{ fontSize: 8.5 }}>
                  {m.nombre} · {m.vendidos} u. · deja {dolares(m.margen)}
                </Text>
              ))}
              {lista.length > 6 && (
                <Text style={[s.ayuda, { fontSize: 8 }]}>
                  y {lista.length - 6} más
                </Text>
              )}
            </View>
          ))}
        </View>
        {menu.some((m) => (m.costoPorcentaje ?? 0) > 0.35) && (
          <>
            <Text style={s.h2}>Recetas caras para su precio</Text>
            <Tabla
              columnas={[
                { titulo: "Producto", ancho: 3, valor: (m) => m.nombre },
                {
                  titulo: "Precio",
                  ancho: 1,
                  valor: (m) => dolares(m.precioCobradoCentavos),
                  derecha: true,
                },
                {
                  titulo: "Costo receta",
                  ancho: 1.2,
                  valor: (m) => dolares(m.costoCentavos),
                  derecha: true,
                },
                {
                  titulo: "Costo / precio",
                  ancho: 1.2,
                  valor: (m) => pct(m.costoPorcentaje),
                  derecha: true,
                },
              ]}
              filas={menu
                .filter((m) => (m.costoPorcentaje ?? 0) > 0.35)
                .sort(
                  (a, b) => (b.costoPorcentaje ?? 0) - (a.costoPorcentaje ?? 0),
                )
                .slice(0, 10)}
              vacio=""
            />
            <Explica>
              En heladería, lo sano es que los ingredientes cuesten menos del 35
              % del precio. Estos productos se pasan: cada venta deja poco.
              Revisa las cantidades de la receta o el precio.
            </Explica>
          </>
        )}
      </Marco>

      {/* 3. Dónde se pierde plata */}
      <Marco d={d}>
        <Titulo n={3}>Dónde se pierde plata</Titulo>
        <Text style={s.ayuda}>
          Todo lo que salió del local sin convertirse en una venta. En total:{" "}
          {dolares(totalPerdido)}
          {t.totalCentavos > 0
            ? `, el ${pct(totalPerdido / t.totalCentavos)} de lo vendido.`
            : "."}
        </Text>
        <Barras
          color={C.rojo}
          filas={fugas.map((f) => ({ nombre: f.nombre, valor: f.valor }))}
        />
        {fugas.map((f) => (
          <View key={f.nombre} style={{ marginTop: 8 }} wrap={false}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>
              {f.nombre}: {dolares(f.valor)}
            </Text>
            <Text style={s.ayuda}>{f.explica}</Text>
            {f.valor > 0 && (
              <Text style={{ fontSize: 9, marginTop: 1 }}>
                Qué hacer: {f.hacer}
              </Text>
            )}
          </View>
        ))}

        {d.analisis.resumen.porMotivo.length > 0 && (
          <>
            <Text style={s.h2}>Mermas por motivo</Text>
            <Barras
              color={C.rojo}
              filas={d.analisis.resumen.porMotivo.map((m) => ({
                nombre: MOTIVO[m.motivo] ?? m.motivo,
                valor: m.centavos,
              }))}
            />
          </>
        )}

        {d.analisis.fugas.filter(
          (f) => f.mermaCentavos + f.sinExplicarCentavos > 0,
        ).length > 0 && (
          <>
            <Text style={s.h2}>Ingredientes donde más se pierde</Text>
            <Tabla
              columnas={[
                { titulo: "Ingrediente", ancho: 2.4, valor: (f) => f.nombre },
                {
                  titulo: "Merma",
                  ancho: 1,
                  valor: (f) => dolares(f.mermaCentavos),
                  derecha: true,
                },
                {
                  titulo: "Sin explicar",
                  ancho: 1.1,
                  valor: (f) => dolares(f.sinExplicarCentavos),
                  derecha: true,
                },
                {
                  titulo: "% de lo vendido",
                  ancho: 1.2,
                  valor: (f) => pct(f.porcentaje),
                  derecha: true,
                },
                {
                  titulo: "Último conteo",
                  ancho: 1.3,
                  valor: (f) =>
                    f.ultimoConteo
                      ? FECHA_CORTA.format(f.ultimoConteo)
                      : "Nunca",
                  derecha: true,
                },
              ]}
              filas={d.analisis.fugas
                .filter((f) => f.mermaCentavos + f.sinExplicarCentavos > 0)
                .slice(0, 12)}
              vacio=""
            />
            <Explica>
              «% de lo vendido» compara lo que se perdió con lo que se usó en
              ventas: un 10 % significa que por cada 10 porciones vendidas se
              perdió una. Si el último conteo es viejo, la cifra «sin explicar»
              es menos confiable: cuenta ese ingrediente.
            </Explica>
          </>
        )}
      </Marco>

      {/* 4. Cajas y personas */}
      <Marco d={d}>
        <Titulo n={4}>Cajas y personas</Titulo>
        <Text style={s.h2}>Ventas por persona</Text>
        <Barras
          filas={d.cajeros.map((c) => ({
            nombre: c.nombre,
            valor: c.totalCentavos,
            nota: `${c.ventas} ventas`,
          }))}
        />
        <Text style={s.h2}>Descuadres, anulaciones y mermas por persona</Text>
        <Tabla
          columnas={[
            { titulo: "Persona", ancho: 2.4, valor: (p) => p.nombre },
            {
              titulo: "Turnos",
              ancho: 0.8,
              valor: (p) => String(p.turnos),
              derecha: true,
            },
            {
              titulo: "Anuló",
              ancho: 1.4,
              valor: (p) =>
                p.anuladas
                  ? `${p.anuladas} · ${dolares(p.anuladoCentavos)}`
                  : "—",
              derecha: true,
            },
            {
              titulo: "Faltó",
              ancho: 1,
              valor: (p) =>
                p.faltanteCentavos ? dolares(p.faltanteCentavos) : "—",
              derecha: true,
            },
            {
              titulo: "Sobró",
              ancho: 1,
              valor: (p) =>
                p.sobranteCentavos ? dolares(p.sobranteCentavos) : "—",
              derecha: true,
            },
            {
              titulo: "Mermas",
              ancho: 1,
              valor: (p) => (p.mermaCentavos ? dolares(p.mermaCentavos) : "—"),
              derecha: true,
            },
          ]}
          filas={d.analisis.personas}
          vacio="Nadie trabajó en este periodo."
        />
        <Explica>
          Un descuadre aislado pasa; el mismo patrón repetido en una persona
          (siempre falta, muchas anulaciones) es lo que hay que conversar. Que
          sobre también es señal de error: puede ser un vuelto mal dado.
        </Explica>

        <Text style={s.h2}>Cierres de caja con descuadre</Text>
        <View style={s.filaCifras}>
          <Cifra
            nombre="Faltó"
            valor={dolares(d.diferencias.faltanteCentavos)}
            color={C.rojo}
          />
          <Cifra
            nombre="Sobró"
            valor={dolares(d.diferencias.sobranteCentavos)}
          />
          <Cifra
            nombre="Lo pone el local"
            valor={dolares(d.diferencias.localCentavos)}
          />
          <Cifra
            nombre="Descontado"
            valor={dolares(d.diferencias.descontadoCentavos)}
          />
        </View>
        <Tabla
          columnas={[
            {
              titulo: "Cierre",
              ancho: 1.6,
              valor: (h) =>
                `${h.caja}, ${FECHA_CORTA.format(h.cerradoEn ?? d.desde)}`,
            },
            { titulo: "Cerró", ancho: 2, valor: (h) => h.cerradoPor },
            {
              titulo: "Diferencia",
              ancho: 1.2,
              valor: (h) =>
                `${h.diferenciaCentavos < 0 ? "Faltó " : "Sobró "}${dolares(Math.abs(h.diferenciaCentavos))}`,
              derecha: true,
            },
            {
              titulo: "Revisión",
              ancho: 1.3,
              valor: (h) =>
                h.revision === null
                  ? "Pendiente"
                  : h.descontadoCentavos > 0
                    ? "Descontado"
                    : "Visto bueno",
              derecha: true,
            },
          ]}
          filas={d.diferencias.historial.slice(0, 20)}
          vacio="Todas las cajas cuadraron en este periodo."
        />
        {d.diferencias.pendientes > 0 && (
          <Explica>
            {d.diferencias.pendientes} cierre
            {d.diferencias.pendientes === 1 ? "" : "s"} espera
            {d.diferencias.pendientes === 1 ? "" : "n"} tu revisión en Cierres
            de caja: decide si lo pone el local o se descuenta.
          </Explica>
        )}
        {d.porCaja.length > 1 && (
          <>
            <Text style={s.h2}>Ventas por caja</Text>
            <Barras
              filas={d.porCaja.map((c) => ({
                nombre: c.nombre,
                valor: c.totalCentavos,
                nota: `${c.ventas} ventas`,
              }))}
            />
          </>
        )}
      </Marco>

      {/* 5. Bodega */}
      <Marco d={d}>
        <Titulo n={5}>Bodega: qué falta y qué comprar</Titulo>
        <Text style={s.h2}>Ingredientes en el mínimo o agotados</Text>
        <Tabla
          columnas={[
            { titulo: "Ingrediente", ancho: 3, valor: (i) => i.nombre },
            {
              titulo: "Hay",
              ancho: 1.2,
              valor: (i) => `${i.stock} ${i.unidad}`,
              derecha: true,
            },
            {
              titulo: "Mínimo",
              ancho: 1.2,
              valor: (i) => `${i.minimo} ${i.unidad}`,
              derecha: true,
            },
            {
              titulo: "Estado",
              ancho: 1,
              valor: (i) => (i.agotado ? "Agotado" : "Bajo"),
              derecha: true,
            },
          ]}
          filas={d.bajos.insumos}
          vacio="Todo está sobre el mínimo."
        />
        <Explica>
          Si falta un ingrediente básico, los productos que lo llevan no se
          pueden vender; si falta un adorno, se venden sin él. Reponer primero
          lo agotado y lo que llevan los productos más vendidos.
        </Explica>

        <Text style={s.h2}>Sugerencia de compra</Text>
        <Tabla
          columnas={[
            { titulo: "Ingrediente", ancho: 2.6, valor: (c) => c.nombre },
            {
              titulo: "Hay",
              ancho: 1.1,
              valor: (c) => `${c.stock} ${c.unidad}`,
              derecha: true,
            },
            {
              titulo: "Comprar",
              ancho: 1.1,
              valor: (c) => `${c.cantidad} ${c.unidad}`,
              derecha: true,
            },
            {
              titulo: "Costo aprox.",
              ancho: 1.1,
              valor: (c) =>
                c.costoCentavos === null ? "—" : dolares(c.costoCentavos),
              derecha: true,
            },
            {
              titulo: "Urgencia",
              ancho: 1,
              valor: (c) =>
                c.urgencia === "ya"
                  ? "Ya"
                  : c.urgencia === "pronto"
                    ? "Pronto"
                    : "—",
              derecha: true,
            },
          ]}
          filas={d.analisis.comprar.slice(0, 15)}
          vacio="No hace falta comprar nada por ahora."
        />
        <Explica>
          Se calcula con lo que se usó por día en las últimas semanas y cuánto
          tarda en llegar: es lo necesario para no quedarse sin stock hasta la
          próxima compra. Es una sugerencia; ajústala si viene un feriado o una
          promoción.
        </Explica>
        {d.analisis.porVencer.length > 0 && (
          <>
            <Text style={s.h2}>Por vencer pronto</Text>
            <Text style={s.ayuda}>
              {d.analisis.porVencer.length} lote
              {d.analisis.porVencer.length === 1 ? "" : "s"} por{" "}
              {dolares(d.analisis.resumen.porVencerCentavos)} vence
              {d.analisis.porVencer.length === 1 ? "" : "n"} en los próximos
              días: úsalos primero o haz una promoción con ellos.
            </Text>
          </>
        )}
      </Marco>

      {/* 6. Cómo se calcula */}
      <Marco d={d}>
        <Titulo n={6}>Cómo se calcula</Titulo>
        {[
          [
            "Vendido",
            "Suma de las ventas completadas, con IVA. Las anuladas no cuentan y se muestran aparte.",
          ],
          [
            "Comparación",
            `Se compara con ${d.comparacion}. Para «hoy» se corta a la misma hora, así se compara parejo.`,
          ],
          ["Ticket promedio", "Lo vendido dividido para el número de ventas."],
          [
            "Margen",
            "Precio cobrado sin IVA menos el costo de la receta, con el costo promedio de lo comprado. Si a un ingrediente le falta costo, ese producto sale como incompleto.",
          ],
          [
            "Faltantes de caja",
            "Lo contado al cerrar menos lo que el sistema esperaba (fondo + efectivo cobrado + movimientos).",
          ],
          [
            "Inventario sin explicar",
            "Lo que dicen los conteos de bodega frente a lo que debería quedar según ventas y mermas registradas. Mientras más seguido se cuenta, más exacta es.",
          ],
          [
            "Mermas",
            "Lo registrado en Bodega como vencido, dañado, error al preparar, cortesía o consumo del personal, valorado al costo.",
          ],
          [
            "Sugerencia de compra",
            "Consumo diario promedio por los días de cobertura, más un margen de seguridad, menos lo que hay.",
          ],
        ].map(([t2, x]) => (
          <View key={t2} style={{ marginTop: 8 }} wrap={false}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>{t2}</Text>
            <Text style={s.ayuda}>{x}</Text>
          </View>
        ))}
      </Marco>
    </Document>
  );
}
