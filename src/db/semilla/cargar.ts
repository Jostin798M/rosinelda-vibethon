/**
 * Carga los datos de demostración. Borra todo lo anterior y vuelve a
 * cargar dentro de una sola transacción: si algo falla, la base queda
 * como estaba.
 *
 * La usan el script `pnpm db:semilla` y las pruebas de integración.
 */

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { isNotNull } from "drizzle-orm";
import { esBasicoPorDefecto } from "@/lib/basicos";
import type { Db } from "../conexion";
import * as t from "../esquema";
import { IDENTIFICACION_CONSUMIDOR_FINAL } from "../esquema";
import { costoDeCompra, diasEntrega, vidaUtil } from "./costos";
import {
  AJUSTES,
  CAJAS,
  CATEGORIAS,
  CLIENTES,
  CUENTAS_BANCARIAS,
  INSUMOS,
  MESAS,
  PROMOCIONES,
  PUBLICACIONES,
  USUARIOS,
} from "./datos";
import { fotoLibre } from "./fotos-libres";

/** URLs públicas de fotos y videos (Vercel Blob) por slug de medio. */
export type Medios = {
  imagen(slug: string): string | null;
  video(slug: string): string | null;
  arteRedes(slug: string): string | null;
  /** Elementos gráficos de la marca (fruta, logo) en la carpeta sitio/. */
  elemento(slug: string): string | null;
  /** Fotos de licencia libre en libres/ (ver fotos-libres.ts). */
  libre(slug: string): string | null;
};

export const SIN_MEDIOS: Medios = {
  imagen: () => null,
  video: () => null,
  arteRedes: () => null,
  elemento: () => null,
  libre: () => null,
};

/** Foto propia si la hay; si no, la libre que le corresponde por nombre. */
function fotoDe(medios: Medios, nombre: string, propia: string | null) {
  if (propia) return propia;
  const slug = fotoLibre(nombre);
  return slug ? medios.libre(slug) : null;
}

/**
 * Capacidad de bodega cuando la semilla no la indica: lo que haya o
 * cuatro veces el mínimo, lo que sea mayor, redondeado a un número
 * cómodo de leer (múltiplo de 50 o de 500).
 */
export function capacidadSugerida(stock: number, minimo: number) {
  const base = Math.max(stock * 1.25, minimo * 4, 1);
  const paso = base >= 2000 ? 500 : 50;
  return Math.ceil(base / paso) * paso;
}

export type ResumenSemilla = {
  categorias: number;
  productos: number;
  insumos: number;
  recetas: number;
  usuarios: number;
  promociones: number;
  publicaciones: number;
  productosConFoto: number;
  mesas: number;
};

/** Orden de borrado: primero lo que depende de otras tablas. */
const TABLAS_EN_ORDEN_DE_BORRADO = [
  t.aviso,
  t.pedidoMesaItem,
  t.pedidoMesa,
  t.mesa,
  t.movimientoInventario,
  t.pago,
  t.factura,
  t.ventaDetalle,
  t.venta,
  t.descuentoCaja,
  t.trasladoTurno,
  t.cambioPuesto,
  t.puestoCaja,
  t.movimientoCaja,
  t.turnoCaja,
  t.caja,
  t.receta,
  t.promocion,
  t.producto,
  t.categoria,
  t.insumo,
  t.cliente,
  t.publicacionRed,
  t.ajusteLocal,
  t.cuentaBancaria,
  t.secuencia,
  t.sesion,
  t.cuenta,
  t.verificacion,
  t.usuario,
] as const;

export async function cargarSemilla(
  db: Db,
  medios: Medios = SIN_MEDIOS,
): Promise<ResumenSemilla> {
  // Hashear fuera de la transacción: es lento a propósito (protege
  // contraseñas) y no conviene tener la base bloqueada mientras tanto.
  const usuarios = await Promise.all(
    USUARIOS.map(async (u) => ({
      ...u,
      id: randomUUID(),
      hash: await hashPassword(u.contrasena),
    })),
  );

  return db.transaction(async (tx) => {
    for (const tabla of TABLAS_EN_ORDEN_DE_BORRADO) {
      // Las partes de una mesa dividida apuntan a su mesa: van primero.
      if (tabla === t.mesa)
        await tx.delete(t.mesa).where(isNotNull(t.mesa.padreId));
      await tx.delete(tabla);
    }

    // Usuarios con cuenta de correo y contraseña (formato de Better Auth).
    for (const u of usuarios) {
      await tx.insert(t.usuario).values({
        id: u.id,
        name: u.nombre,
        email: u.correo,
        emailVerified: true,
        role: u.rol,
        image: u.avatar,
      });
      await tx.insert(t.cuenta).values({
        id: randomUUID(),
        accountId: u.id,
        providerId: "credential",
        userId: u.id,
        password: u.hash,
      });
    }
    const admin = usuarios.find((u) => u.rol === "admin");

    await tx.insert(t.ajusteLocal).values({ id: 1, ...AJUSTES });
    await tx
      .insert(t.cuentaBancaria)
      .values(
        CUENTAS_BANCARIAS.map((c, orden) => ({ ...c, orden: orden + 1 })),
      );
    await tx
      .insert(t.caja)
      .values(CAJAS.map((nombre, orden) => ({ nombre, orden: orden + 1 })));
    await tx.insert(t.secuencia).values({ nombre: "factura", valor: 0 });
    await tx.insert(t.mesa).values(MESAS.map((m, orden) => ({ ...m, orden })));

    await tx.insert(t.cliente).values([
      {
        tipoIdentificacion: "consumidor_final",
        identificacion: IDENTIFICACION_CONSUMIDOR_FINAL,
        nombre: "Consumidor final",
      },
      ...CLIENTES.map((c) => ({
        tipoIdentificacion: c.tipo,
        identificacion: c.identificacion,
        nombre: c.nombre,
      })),
    ]);

    // Insumos, cada uno con su ingreso inicial en el historial.
    const insumoPorNombre = new Map<string, number>();
    for (const i of INSUMOS) {
      const [fila] = await tx
        .insert(t.insumo)
        .values({
          nombre: i.nombre,
          unidad: i.unidad,
          tipo: i.tipo,
          stockActual: i.stock,
          stockMinimo: i.minimo,
          capacidad: i.capacidad ?? capacidadSugerida(i.stock, i.minimo),
          diasEntrega: diasEntrega(i.tipo),
          vidaUtilDias: vidaUtil(i.nombre, i.tipo),
          imagenUrl: fotoDe(
            medios,
            i.nombre,
            i.elemento ? medios.elemento(i.elemento) : null,
          ),
        })
        .returning({ id: t.insumo.id });
      insumoPorNombre.set(i.nombre, fila.id);
      await tx.insert(t.movimientoInventario).values({
        insumoId: fila.id,
        tipo: "ingreso",
        cantidad: i.stock,
        stockResultante: i.stock,
        nota: "Inventario inicial",
        usuarioId: admin?.id,
      });
      // Lo que hay al empezar es un lote más, con lo que costó.
      const vida = vidaUtil(i.nombre, i.tipo);
      if (i.stock > 0)
        await tx.insert(t.loteInsumo).values({
          insumoId: fila.id,
          cantidadInicial: i.stock,
          cantidadRestante: i.stock,
          costoCentavos: costoDeCompra(i, i.stock),
          expiraEn: vida ? new Date(Date.now() + vida * 86_400_000) : null,
          usuarioId: admin?.id,
        });
    }

    let productos = 0;
    let recetas = 0;
    let productosConFoto = 0;
    const productoPorSlug = new Map<string, number>();

    for (const [ordenCategoria, c] of CATEGORIAS.entries()) {
      const [categoria] = await tx
        .insert(t.categoria)
        .values({
          nombre: c.nombre,
          slug: c.slug,
          descripcion: c.descripcion,
          orden: ordenCategoria,
        })
        .returning({ id: t.categoria.id });

      for (const [orden, p] of c.productos.entries()) {
        const imagenUrl = fotoDe(
          medios,
          p.nombre,
          p.medio ? medios.imagen(p.medio) : null,
        );
        if (imagenUrl) productosConFoto++;
        const [producto] = await tx
          .insert(t.producto)
          .values({
            categoriaId: categoria.id,
            nombre: p.nombre,
            slug: p.slug,
            descripcion: p.descripcion,
            precioCentavos: p.precio,
            imagenUrl,
            videoUrl: p.medio ? medios.video(p.medio) : null,
            destacado: p.destacado ?? false,
            orden,
          })
          .returning({ id: t.producto.id });
        productoPorSlug.set(p.slug, producto.id);
        productos++;

        for (const [nombreInsumo, cantidad] of p.receta) {
          const insumoId = insumoPorNombre.get(nombreInsumo);
          if (!insumoId) {
            throw new Error(
              `La receta de «${p.nombre}» usa un insumo inexistente: «${nombreInsumo}».`,
            );
          }
          const datosInsumo = INSUMOS.find((i) => i.nombre === nombreInsumo);
          await tx.insert(t.receta).values({
            productoId: producto.id,
            insumoId,
            cantidad,
            basico: datosInsumo ? esBasicoPorDefecto(datosInsumo) : false,
          });
          recetas++;
        }
      }
    }

    const hoy = new Date();
    for (const [orden, promo] of PROMOCIONES.entries()) {
      const productoId = productoPorSlug.get(promo.producto);
      await tx.insert(t.promocion).values({
        titulo: promo.titulo,
        descripcion: promo.descripcion,
        etiqueta: promo.etiqueta,
        productoId,
        tipo: promo.tipo,
        precioPromoCentavos: promo.precioPromo ?? null,
        descuentoBp: promo.descuentoBp ?? null,
        dias: promo.dias ?? null,
        imagenUrl: medios.imagen(promo.producto),
        iniciaEn: hoy,
        orden,
      });
    }

    let publicaciones = 0;
    for (const [orden, pub] of PUBLICACIONES.entries()) {
      const imagenUrl = medios.arteRedes(pub.medio);
      if (!imagenUrl) continue; // sin imagen no se publica
      await tx.insert(t.publicacionRed).values({
        red: "facebook",
        url: AJUSTES.facebookUrl,
        imagenUrl,
        texto: pub.texto,
        publicadaEn: new Date(hoy.getTime() - orden * 3 * 86_400_000),
        orden,
      });
      publicaciones++;
    }

    return {
      categorias: CATEGORIAS.length,
      productos,
      insumos: INSUMOS.length,
      recetas,
      usuarios: usuarios.length,
      promociones: PROMOCIONES.length,
      publicaciones,
      productosConFoto,
      mesas: MESAS.length,
    };
  });
}
