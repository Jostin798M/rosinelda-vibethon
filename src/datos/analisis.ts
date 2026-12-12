import {
  and,
  asc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  sql,
} from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  caja,
  categoria,
  insumo,
  loteInsumo,
  type MotivoAjuste,
  movimientoInventario,
  producto,
  receta,
  turnoCaja,
  usuario,
  venta,
  ventaDetalle,
} from "@/db/esquema";
import {
  desviacion,
  matrizDeMenu,
  media,
  pronosticar,
  riesgoDeVencimiento,
  sugerirCompra,
  sumarDias,
} from "@/lib/analisis";
import { diaDeEcuador } from "@/lib/fechas";

const DIA = 86_400_000;

type MotivoMerma = Exclude<MotivoAjuste, "conteo">;

/**
 * Todo el análisis del negocio en una pasada: dónde se pierde plata, qué
 * comprar, qué se va a vencer, cuánto se venderá, quién y cuándo, cuánto
 * deja cada producto y las mermas por motivo.
 *
 * `dias`: la ventana que se mira hacia atrás (consumo, mermas, ventas).
 */
export async function analisisDelNegocio(
  db: DbOTx,
  { ahora = Date.now(), dias = 28 }: { ahora?: number; dias?: number } = {},
) {
  const desde = new Date(ahora - dias * DIA);
  const hasta = new Date(ahora);
  const hoy = diaDeEcuador(ahora);
  const primerDia = sumarDias(hoy, -dias);

  const [
    insumos,
    costos,
    costosHistoricos,
    movimientos,
    lotes,
    compras,
    conteos,
    ventas,
    productos,
    recetas,
    vendidos,
    turnos,
    ventasDeTurnos,
  ] = await Promise.all([
    db.select().from(insumo).where(eq(insumo.activo, true)),
    // Costo por unidad: lo pagado en los últimos 90 días (o desde siempre).
    db
      .select({
        insumoId: loteInsumo.insumoId,
        costo: sql<number>`sum(${loteInsumo.costoCentavos})`,
        cantidad: sql<number>`sum(${loteInsumo.cantidadInicial})`,
      })
      .from(loteInsumo)
      .where(
        and(
          isNotNull(loteInsumo.costoCentavos),
          gte(loteInsumo.entradaEn, new Date(ahora - 90 * DIA)),
        ),
      )
      .groupBy(loteInsumo.insumoId),
    db
      .select({
        insumoId: loteInsumo.insumoId,
        costo: sql<number>`sum(${loteInsumo.costoCentavos})`,
        cantidad: sql<number>`sum(${loteInsumo.cantidadInicial})`,
      })
      .from(loteInsumo)
      .where(isNotNull(loteInsumo.costoCentavos))
      .groupBy(loteInsumo.insumoId),
    db
      .select({
        insumoId: movimientoInventario.insumoId,
        tipo: movimientoInventario.tipo,
        motivo: movimientoInventario.motivo,
        cantidad: movimientoInventario.cantidad,
        creadoEn: movimientoInventario.creadoEn,
        usuarioId: movimientoInventario.usuarioId,
      })
      .from(movimientoInventario)
      .where(
        and(
          gte(movimientoInventario.creadoEn, desde),
          lt(movimientoInventario.creadoEn, hasta),
        ),
      ),
    db
      .select()
      .from(loteInsumo)
      .where(and(gt(loteInsumo.cantidadRestante, 0), isNull(loteInsumo.bajaEn)))
      .orderBy(
        sql`${loteInsumo.expiraEn} is null`,
        asc(loteInsumo.expiraEn),
        asc(loteInsumo.entradaEn),
      ),
    db
      .select({
        insumoId: loteInsumo.insumoId,
        costo: sql<number>`coalesce(sum(${loteInsumo.costoCentavos}), 0)`,
      })
      .from(loteInsumo)
      .where(
        and(gte(loteInsumo.entradaEn, desde), lt(loteInsumo.entradaEn, hasta)),
      )
      .groupBy(loteInsumo.insumoId),
    db
      .select({
        insumoId: movimientoInventario.insumoId,
        ultimo: sql<number>`max(${movimientoInventario.creadoEn})`,
      })
      .from(movimientoInventario)
      .where(eq(movimientoInventario.motivo, "conteo"))
      .groupBy(movimientoInventario.insumoId),
    // Para el pronóstico, el doble de la ventana.
    db
      .select({ creadoEn: venta.creadoEn, total: venta.totalCentavos })
      .from(venta)
      .where(
        and(
          eq(venta.estado, "completada"),
          gte(venta.creadoEn, new Date(ahora - 2 * dias * DIA)),
          lt(venta.creadoEn, hasta),
        ),
      ),
    db
      .select({
        id: producto.id,
        nombre: producto.nombre,
        precio: producto.precioCentavos,
        categoria: categoria.nombre,
      })
      .from(producto)
      .innerJoin(categoria, eq(categoria.id, producto.categoriaId))
      .where(eq(producto.activo, true)),
    db.select().from(receta),
    db
      .select({
        productoId: ventaDetalle.productoId,
        cantidad: sql<number>`sum(${ventaDetalle.cantidad})`,
        total: sql<number>`sum(${ventaDetalle.totalCentavos})`,
      })
      .from(ventaDetalle)
      .innerJoin(venta, eq(venta.id, ventaDetalle.ventaId))
      .where(
        and(
          eq(venta.estado, "completada"),
          gte(venta.creadoEn, desde),
          lt(venta.creadoEn, hasta),
        ),
      )
      .groupBy(ventaDetalle.productoId),
    db
      .select({
        id: turnoCaja.id,
        caja: caja.nombre,
        abiertoEn: turnoCaja.abiertoEn,
        cerradoEn: turnoCaja.cerradoEn,
        esperado: turnoCaja.esperadoCentavos,
        contado: turnoCaja.contadoCentavos,
        revision: turnoCaja.revision,
      })
      .from(turnoCaja)
      .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
      .where(
        and(
          eq(turnoCaja.estado, "cerrado"),
          gte(turnoCaja.cerradoEn, desde),
          lt(turnoCaja.cerradoEn, hasta),
        ),
      ),
    db
      .select({
        turnoId: venta.turnoId,
        usuarioId: venta.usuarioId,
        nombre: usuario.name,
        estado: venta.estado,
        total: venta.totalCentavos,
      })
      .from(venta)
      .innerJoin(usuario, eq(usuario.id, venta.usuarioId))
      .where(
        and(
          gte(venta.creadoEn, desde),
          lt(venta.creadoEn, hasta),
          isNotNull(venta.turnoId),
        ),
      ),
  ]);

  // --- Costo por unidad de cada insumo (centavos, con decimales) --------
  const costoUnitario = new Map<number, number>();
  for (const c of [...costosHistoricos, ...costos])
    if (Number(c.cantidad) > 0)
      costoUnitario.set(c.insumoId, Number(c.costo) / Number(c.cantidad));
  const valor = (insumoId: number, cantidad: number) =>
    Math.round(cantidad * (costoUnitario.get(insumoId) ?? 0));

  // --- 1 y 7. Consumo teórico, mermas y lo que falta sin explicación ----
  type Cuenta = {
    teorico: number;
    mermas: Partial<Record<MotivoMerma, number>>;
    sinExplicar: number;
    porDia: Map<string, number>;
  };
  const cuentas = new Map<number, Cuenta>();
  const cuenta = (id: number) => {
    let c = cuentas.get(id);
    if (!c) {
      c = { teorico: 0, mermas: {}, sinExplicar: 0, porDia: new Map() };
      cuentas.set(id, c);
    }
    return c;
  };
  const mermasPorUsuario = new Map<string, number>();
  const mermasEn: { cuando: number; centavos: number }[] = [];
  for (const m of movimientos) {
    if (m.tipo === "ingreso") continue;
    const c = cuenta(m.insumoId);
    const sale = -m.cantidad;
    if (m.tipo === "venta" || m.tipo === "anulacion") c.teorico += sale;
    else if (!m.motivo || m.motivo === "conteo") c.sinExplicar += sale;
    else {
      c.mermas[m.motivo] = (c.mermas[m.motivo] ?? 0) + sale;
      const centavos = valor(m.insumoId, sale);
      mermasEn.push({ cuando: m.creadoEn.getTime(), centavos });
      if (m.usuarioId)
        mermasPorUsuario.set(
          m.usuarioId,
          (mermasPorUsuario.get(m.usuarioId) ?? 0) + centavos,
        );
    }
    const dia = diaDeEcuador(m.creadoEn);
    c.porDia.set(dia, (c.porDia.get(dia) ?? 0) + sale);
  }

  const ultimoConteo = new Map(
    conteos.map((c) => [c.insumoId, new Date(Number(c.ultimo))]),
  );
  const comprasPorInsumo = new Map(
    compras.map((c) => [c.insumoId, Number(c.costo)]),
  );
  const lotesPorInsumo = new Map<number, typeof lotes>();
  for (const l of lotes) {
    const lista = lotesPorInsumo.get(l.insumoId) ?? [];
    lista.push(l);
    lotesPorInsumo.set(l.insumoId, lista);
  }

  const diasCompletos = Array.from({ length: dias }, (_, i) =>
    sumarDias(primerDia, i),
  );

  const porInsumo = insumos.map((i) => {
    const c = cuentas.get(i.id) ?? {
      teorico: 0,
      mermas: {},
      sinExplicar: 0,
      porDia: new Map<string, number>(),
    };
    const merma = Object.values(c.mermas).reduce((s, v) => s + (v ?? 0), 0);
    const serie = diasCompletos.map((d) => Math.max(0, c.porDia.get(d) ?? 0));
    const consumoDiario = media(serie);
    const compra = sugerirCompra({
      stock: i.stockActual,
      consumoDiario,
      desviacionDiaria: desviacion(serie),
      diasEntrega: i.diasEntrega,
      capacidad: i.capacidad,
      vidaUtilDias: i.vidaUtilDias,
    });
    const riesgo = riesgoDeVencimiento(
      lotesPorInsumo.get(i.id) ?? [],
      consumoDiario,
      ahora,
    );
    const conteo = ultimoConteo.get(i.id) ?? null;
    return {
      id: i.id,
      nombre: i.nombre,
      unidad: i.unidad,
      tipo: i.tipo,
      stock: i.stockActual,
      capacidad: i.capacidad,
      costoUnitario: costoUnitario.get(i.id) ?? null,
      teorico: c.teorico,
      merma,
      mermas: c.mermas,
      sinExplicar: c.sinExplicar,
      consumoDiario,
      compra,
      riesgo,
      ultimoConteo: conteo,
      compradoCentavos: comprasPorInsumo.get(i.id) ?? 0,
    };
  });

  const fugas = porInsumo
    .filter((i) => i.teorico > 0 || i.sinExplicar !== 0 || i.merma > 0)
    .map((i) => ({
      id: i.id,
      nombre: i.nombre,
      unidad: i.unidad,
      teorico: i.teorico,
      merma: i.merma,
      sinExplicar: i.sinExplicar,
      real: i.teorico + i.merma + i.sinExplicar,
      /** Lo que se fue sin venderse, sobre lo que se vendió. */
      porcentaje: i.teorico > 0 ? (i.merma + i.sinExplicar) / i.teorico : null,
      mermaCentavos: valor(i.id, i.merma),
      sinExplicarCentavos: valor(i.id, i.sinExplicar),
      sinCosto: i.costoUnitario === null,
      ultimoConteo: i.ultimoConteo,
      conteoViejo:
        !i.ultimoConteo || ahora - i.ultimoConteo.getTime() > 14 * DIA,
    }))
    .sort(
      (a, b) =>
        b.mermaCentavos +
        b.sinExplicarCentavos -
        (a.mermaCentavos + a.sinExplicarCentavos),
    );

  // --- 2. Qué comprar ---------------------------------------------------
  const comprar = porInsumo
    .filter((i) => i.compra.urgencia)
    .map((i) => ({
      id: i.id,
      nombre: i.nombre,
      unidad: i.unidad,
      stock: i.stock,
      consumoDiario: i.consumoDiario,
      ...i.compra,
      costoCentavos:
        i.costoUnitario === null ? null : valor(i.id, i.compra.cantidad),
    }))
    .sort(
      (a, b) =>
        (a.urgencia === "ya" ? 0 : 1) - (b.urgencia === "ya" ? 0 : 1) ||
        a.cobertura - b.cobertura,
    );

  // --- 3. Comprado de más y lo que se va a vencer -------------------------
  const vencimientos = porInsumo.flatMap((i) =>
    i.riesgo
      .filter((l) => l.seBota > 0)
      .map((l) => ({
        loteId: l.id,
        insumoId: i.id,
        nombre: i.nombre,
        unidad: i.unidad,
        restante: l.cantidadRestante,
        seBota: l.seBota,
        vencido: l.vencido,
        expiraEn: l.expiraEn,
        centavos: valor(i.id, l.seBota),
      })),
  );
  vencimientos.sort(
    (a, b) => (a.expiraEn?.getTime() ?? 0) - (b.expiraEn?.getTime() ?? 0),
  );
  const sobrestock = porInsumo
    .filter((i) => {
      if (i.stock <= 0) return false;
      if (i.consumoDiario <= 0) return true;
      const dias = i.stock / i.consumoDiario;
      return dias > Math.max(30, 2 * (i.compra.entrega + 7));
    })
    .map((i) => {
      const necesario = i.consumoDiario * (i.compra.entrega + 7);
      const deMas = Math.max(0, Math.round(i.stock - necesario));
      return {
        id: i.id,
        nombre: i.nombre,
        unidad: i.unidad,
        stock: i.stock,
        cobertura: i.consumoDiario > 0 ? i.stock / i.consumoDiario : null,
        deMas,
        centavos: valor(i.id, deMas),
      };
    })
    .sort((a, b) => b.centavos - a.centavos);

  // --- 4. Pronóstico de ventas --------------------------------------------
  const ventasPorDia = new Map<string, number>();
  for (const v of ventas) {
    const d = diaDeEcuador(v.creadoEn);
    ventasPorDia.set(d, (ventasPorDia.get(d) ?? 0) + v.total);
  }
  const conVentas = [...ventasPorDia.keys()].filter((d) => d < hoy).sort();
  const serieVentas: { dia: string; valor: number }[] = [];
  if (conVentas.length)
    for (let d = conVentas[0]; d < hoy; d = sumarDias(d, 1))
      serieVentas.push({ dia: d, valor: ventasPorDia.get(d) ?? 0 });
  const pronostico = {
    ...pronosticar(serieVentas, 14),
    historia: serieVentas.slice(-dias),
    hoyHastaAhora: ventasPorDia.get(hoy) ?? 0,
  };

  // --- 5. Cajas: descuadres, anulaciones y mermas por turno ------------
  const porTurno = new Map<
    number,
    { cajeros: Map<string, string>; anuladas: number; anuladoCentavos: number }
  >();
  const porPersona = new Map<
    string,
    {
      nombre: string;
      turnos: Set<number>;
      ventas: number;
      anuladas: number;
      anuladoCentavos: number;
      faltanteCentavos: number;
      sobranteCentavos: number;
    }
  >();
  for (const v of ventasDeTurnos) {
    if (v.turnoId === null) continue;
    const t = porTurno.get(v.turnoId) ?? {
      cajeros: new Map(),
      anuladas: 0,
      anuladoCentavos: 0,
    };
    t.cajeros.set(v.usuarioId, v.nombre);
    const p = porPersona.get(v.usuarioId) ?? {
      nombre: v.nombre,
      turnos: new Set<number>(),
      ventas: 0,
      anuladas: 0,
      anuladoCentavos: 0,
      faltanteCentavos: 0,
      sobranteCentavos: 0,
    };
    p.turnos.add(v.turnoId);
    p.ventas++;
    if (v.estado === "anulada") {
      t.anuladas++;
      t.anuladoCentavos += v.total;
      p.anuladas++;
      p.anuladoCentavos += v.total;
    }
    porTurno.set(v.turnoId, t);
    porPersona.set(v.usuarioId, p);
  }
  const turnosConPerdida = turnos
    .map((t) => {
      const info = porTurno.get(t.id);
      const diferencia = (t.contado ?? 0) - (t.esperado ?? 0);
      const inicio = t.abiertoEn.getTime();
      const fin = t.cerradoEn?.getTime() ?? ahora;
      const mermaCentavos = mermasEn
        .filter((m) => m.cuando >= inicio && m.cuando <= fin)
        .reduce((s, m) => s + m.centavos, 0);
      // Lo que no cuadró se reparte entre quienes atendieron.
      const cajeros = [...(info?.cajeros.keys() ?? [])];
      for (const id of cajeros) {
        const p = porPersona.get(id);
        if (!p) continue;
        const parte = Math.round(diferencia / cajeros.length);
        if (parte < 0) p.faltanteCentavos += -parte;
        else p.sobranteCentavos += parte;
      }
      return {
        id: t.id,
        caja: t.caja,
        cerradoEn: t.cerradoEn,
        cajeros: [...(info?.cajeros.values() ?? [])],
        diferenciaCentavos: diferencia,
        revision: t.revision,
        anuladas: info?.anuladas ?? 0,
        anuladoCentavos: info?.anuladoCentavos ?? 0,
        mermaCentavos,
      };
    })
    .filter(
      (t) =>
        t.diferenciaCentavos !== 0 || t.anuladas > 0 || t.mermaCentavos > 0,
    )
    .sort(
      (a, b) =>
        Math.abs(b.diferenciaCentavos) +
        b.anuladoCentavos -
        (Math.abs(a.diferenciaCentavos) + a.anuladoCentavos),
    );
  const personas = [...porPersona.entries()]
    .map(([id, p]) => ({
      id,
      nombre: p.nombre,
      turnos: p.turnos.size,
      ventas: p.ventas,
      anuladas: p.anuladas,
      anuladoCentavos: p.anuladoCentavos,
      faltanteCentavos: p.faltanteCentavos,
      sobranteCentavos: p.sobranteCentavos,
      mermaCentavos: mermasPorUsuario.get(id) ?? 0,
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  // --- 6. Costo y margen de cada producto -------------------------------
  const recetaDe = new Map<number, typeof recetas>();
  for (const r of recetas) {
    const lista = recetaDe.get(r.productoId) ?? [];
    lista.push(r);
    recetaDe.set(r.productoId, lista);
  }
  const vendidoDe = new Map(vendidos.map((v) => [v.productoId, v]));
  const conReceta = productos
    .filter((p) => recetaDe.has(p.id))
    .map((p) => {
      const ingredientes = recetaDe.get(p.id) ?? [];
      const costo = ingredientes.reduce(
        (s, r) => s + r.cantidad * (costoUnitario.get(r.insumoId) ?? 0),
        0,
      );
      const v = vendidoDe.get(p.id);
      const cantidad = Number(v?.cantidad ?? 0);
      // Precio real cobrado (con promociones); si no se vendió, el de lista.
      const precio = cantidad > 0 ? Number(v?.total) / cantidad : p.precio;
      return {
        id: p.id,
        nombre: p.nombre,
        categoria: p.categoria,
        precioCentavos: p.precio,
        precioCobradoCentavos: Math.round(precio),
        costoCentavos: Math.round(costo),
        margen: Math.round(precio - costo),
        costoPorcentaje: precio > 0 ? costo / precio : null,
        vendidos: cantidad,
        incompleto: ingredientes.some((r) => !costoUnitario.has(r.insumoId)),
      };
    });
  const menu = matrizDeMenu(conReceta);

  // --- Totales: dónde se pierde ------------------------------------------
  const porMotivo = new Map<MotivoMerma, number>();
  for (const i of porInsumo)
    for (const [motivo, cantidad] of Object.entries(i.mermas) as [
      MotivoMerma,
      number,
    ][])
      porMotivo.set(
        motivo,
        (porMotivo.get(motivo) ?? 0) + valor(i.id, cantidad),
      );
  const mermaCentavos = [...porMotivo.values()].reduce((s, v) => s + v, 0);
  const sinExplicarCentavos = fugas.reduce(
    (s, f) => s + Math.max(0, f.sinExplicarCentavos),
    0,
  );
  const comprasCentavos = compras.reduce((s, c) => s + Number(c.costo), 0);
  const vencidoEnBodega = vencimientos.filter((v) => v.vencido);
  const porVencer = vencimientos.filter((v) => !v.vencido);

  return {
    periodo: { desde, hasta, dias },
    resumen: {
      comprasCentavos,
      mermaCentavos,
      sinExplicarCentavos,
      vencidoEnBodegaCentavos: vencidoEnBodega.reduce(
        (s, v) => s + v.centavos,
        0,
      ),
      porVencerCentavos: porVencer.reduce((s, v) => s + v.centavos, 0),
      /** Mermas registradas sobre lo comprado en el periodo. */
      mermaPorcentaje:
        comprasCentavos > 0 ? mermaCentavos / comprasCentavos : null,
      porMotivo: [...porMotivo.entries()]
        .map(([motivo, centavos]) => ({ motivo, centavos }))
        .sort((a, b) => b.centavos - a.centavos),
      insumosSinConteo: fugas.filter((f) => f.conteoViejo).length,
    },
    fugas,
    comprar,
    vencidoEnBodega,
    porVencer,
    sobrestock,
    pronostico,
    turnos: turnosConPerdida,
    personas,
    menu,
  };
}

export type AnalisisDelNegocio = Awaited<ReturnType<typeof analisisDelNegocio>>;

/** Productos que usan un insumo (para explicar una fuga). */
export async function productosQueUsan(db: DbOTx, insumoIds: number[]) {
  if (insumoIds.length === 0) return [];
  return db
    .select({ insumoId: receta.insumoId, nombre: producto.nombre })
    .from(receta)
    .innerJoin(producto, eq(producto.id, receta.productoId))
    .where(inArray(receta.insumoId, insumoIds));
}
