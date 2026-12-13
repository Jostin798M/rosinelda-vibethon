"use client";

import "leaflet/dist/leaflet.css";
import type { Map as MapaLeaflet, Marker } from "leaflet";
import { useEffect, useRef, useState } from "react";

type Punto = { lat: number; lng: number };

/** Ibarra, por si todavía no hay punto. */
const IBARRA: Punto = { lat: 0.3517, lng: -78.1223 };

const redondear = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * Saca el punto de un enlace de Google Maps pegado: «@0.34,-78.12»,
 * «q=0.34,-78.12» o «!3d0.34!4d-78.12». Sirve también «0.34, -78.12».
 */
export function puntoDeTexto(texto: string): Punto | null {
  const t = decodeURIComponent(texto.trim());
  const patrones = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /^(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)$/,
  ];
  for (const p of patrones) {
    const m = t.match(p);
    if (!m) continue;
    const lat = Number(m[1].replace(",", "."));
    const lng = Number(m[2].replace(",", "."));
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  return null;
}

const TEXTOS_LOCAL = {
  buscar: "Buscar la dirección del local",
  sinPunto: "Toca el mapa en la puerta del local para poner el pin.",
  comoLlegar: "Probar «Cómo llegar» con este punto",
};

/**
 * Elegir un punto tocando el mapa (o arrastrando el pin), o buscando la
 * dirección. Lo elegido va en los campos latitud y longitud del
 * formulario. En Ajustes es la puerta del local («Cómo llegar» del sitio);
 * en el pedido a domicilio, dónde entregar.
 */
export function SelectorMapa({
  latitud = "",
  longitud = "",
  ciudad,
  textos = TEXTOS_LOCAL,
  alCambiar,
  className = "sm:col-span-2",
  alto = "h-80",
}: {
  latitud?: string;
  longitud?: string;
  ciudad: string;
  textos?: { buscar: string; sinPunto: string; comoLlegar?: string };
  alCambiar?: (p: Punto) => void;
  className?: string;
  alto?: string;
}) {
  const inicial =
    latitud && longitud
      ? {
          lat: Number(latitud.replace(",", ".")),
          lng: Number(longitud.replace(",", ".")),
        }
      : null;
  const [punto, setPunto] = useState<Punto | null>(inicial);
  const [busqueda, setBusqueda] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLeaflet | null>(null);
  const pin = useRef<Marker | null>(null);
  const poner = useRef<(p: Punto, centrar?: boolean) => void>(() => {});

  // biome-ignore lint/correctness/useExhaustiveDependencies: el mapa se crea una vez.
  useEffect(() => {
    let vivo = true;
    import("leaflet").then((L) => {
      if (!vivo || !caja.current || mapa.current) return;
      const m = L.map(caja.current, { zoomControl: true }).setView(
        inicial ?? IBARRA,
        inicial ? 17 : 14,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(m);
      // Pin propio (el de Leaflet necesita imágenes aparte).
      const icono = L.divIcon({
        className: "",
        html: '<span style="display:block;width:28px;height:28px;border-radius:50% 50% 50% 0;background:#b5135f;border:3px solid #fff;transform:rotate(-45deg);box-shadow:0 4px 10px rgb(0 0 0/.35)"></span>',
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      });
      poner.current = (p, centrar = false) => {
        const q = { lat: redondear(p.lat), lng: redondear(p.lng) };
        setPunto(q);
        alCambiar?.(q);
        if (pin.current) pin.current.setLatLng(q);
        else {
          pin.current = L.marker(q, { icon: icono, draggable: true }).addTo(m);
          pin.current.on("dragend", () => {
            const ll = pin.current?.getLatLng();
            if (ll) poner.current(ll);
          });
        }
        if (centrar) m.setView(q, Math.max(m.getZoom(), 17));
      };
      if (inicial) poner.current(inicial);
      m.on("click", (e) => poner.current(e.latlng));
      mapa.current = m;
    });
    return () => {
      vivo = false;
      mapa.current?.remove();
      mapa.current = null;
      pin.current = null;
    };
  }, []);

  const buscar = async () => {
    const texto = busqueda.trim();
    if (!texto) return;
    setAviso(null);
    // ¿Pegaron un enlace de Google Maps o coordenadas?
    const directo = puntoDeTexto(texto);
    if (directo) return poner.current(directo, true);
    setBuscando(true);
    try {
      const q = new URLSearchParams({
        q: /ecuador/i.test(texto) ? texto : `${texto}, ${ciudad}, Ecuador`,
        format: "json",
        limit: "1",
        countrycodes: "ec",
      });
      const r = await fetch(`https://nominatim.openstreetmap.org/search?${q}`, {
        headers: { "Accept-Language": "es" },
      });
      const [primero] = (await r.json()) as { lat: string; lon: string }[];
      if (!primero)
        setAviso(
          "No encontré esa dirección. Prueba con las dos calles («Bartolomé García y Teodoro Gómez») o toca el mapa.",
        );
      else {
        poner.current(
          { lat: Number(primero.lat), lng: Number(primero.lon) },
          true,
        );
        setAviso("Revisa que el pin esté en la puerta; si no, arrástralo.");
      }
    } catch {
      setAviso("No se pudo buscar. Toca el mapa para poner el pin.");
    } finally {
      setBuscando(false);
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              buscar();
            }
          }}
          placeholder="Busca la dirección o pega el enlace de Google Maps"
          aria-label={textos.buscar}
          className="h-12 min-w-0 flex-1 rounded-2xl border border-chocolate/15 bg-papel px-4"
        />
        <button
          type="button"
          onClick={buscar}
          disabled={buscando}
          className="h-12 rounded-full bg-chocolate px-5 font-semibold text-crema disabled:opacity-60"
        >
          {buscando ? "Buscando…" : "Buscar"}
        </button>
      </div>
      <div
        ref={caja}
        className={`relative z-0 ${alto} overflow-hidden rounded-2xl bg-crema-200 shadow-[0_0_0_1px_rgb(61_28_12/0.1)]`}
      />
      <p className="text-sm text-chocolate-600">
        {aviso ??
          (punto
            ? "Toca el mapa o arrastra el pin para moverlo."
            : textos.sinPunto)}
      </p>
      {punto && textos.comoLlegar && (
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${punto.lat},${punto.lng}`}
          target="_blank"
          rel="noopener"
          className="inline-block text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
        >
          {textos.comoLlegar}
        </a>
      )}
      <input type="hidden" name="latitud" value={punto?.lat ?? ""} />
      <input type="hidden" name="longitud" value={punto?.lng ?? ""} />
    </div>
  );
}
