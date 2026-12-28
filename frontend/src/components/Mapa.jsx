import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useFetch } from "../lib/useApi.js";
import GoogleMapView from "./GoogleMapView.jsx";

function iconoEvento(evento) {
  const color = evento.esReal ? "#dc2626" : evento.gratis ? "#059669" : "#ea580c";
  const inner = evento.esReal
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10l4-3Z"/></svg>'
    : '<div style="width:10px;height:10px;border-radius:50%;background:#fff"></div>';
  return L.divIcon({
    className: "",
    html: `<div style="width:32px;height:32px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.25)">${inner}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function AjustarVista({ eventos }) {
  const map = useMap();
  useEffect(() => {
    if (!eventos.length) return;
    const puntos = eventos.map((e) => [e.coords.lat, e.coords.lon]);
    map.fitBounds(puntos, { padding: [36, 36], maxZoom: 15, animate: true });
  }, [eventos, map]);
  return null;
}

export default function Mapa({ fecha, setFecha, onOpenEvento, dark }) {
  const { t } = useTranslation();
  const { data, error, loading, recargar } = useFetch("/events");
  const [googleAvailable, setGoogleAvailable] = useState(Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY));
  const handleGoogleError = useCallback(() => setGoogleAvailable(false), []);
  const googleKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const eventos = useMemo(() => {
    const todos = data?.eventos || [];
    const conCoords = todos.filter((e) => e.coords?.lat && e.coords?.lon);
    if (!fecha) return conCoords;
    return conCoords.filter((e) =>
      e.fecha === fecha || (e.fechas?.length > 1 && fecha >= e.fechas[0] && fecha <= e.fechas[e.fechas.length - 1])
    );
  }, [data, fecha]);
  const sinCoords = useMemo(() => {
    let todos = data?.eventos || [];
    if (fecha) {
      todos = todos.filter((e) =>
        e.fecha === fecha || (e.fechas?.length > 1 && fecha >= e.fechas[0] && fecha <= e.fechas[e.fechas.length - 1])
      );
    }
    return todos.filter((evento) => !evento.coords?.lat || !evento.coords?.lon).length;
  }, [data, fecha]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("mapa.subtitulo")}</p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t("mapa.title")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("mapa.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={fecha || ""}
            onChange={(e) => setFecha(e.target.value || null)}
            aria-label={t("eventos.filtrarFecha")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
          {fecha && (
            <button onClick={() => setFecha(null)} className="rounded-xl px-3 py-2 text-xs font-bold text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950">
              {t("mapa.todos")}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-2 text-[10px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300"><span className="h-2 w-2 rounded-full bg-emerald-600" /> {t("eventos.gratis")}</span>
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-2 text-[10px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300"><span className="h-2 w-2 rounded-full bg-orange-600" /> {t("eventos.dePago")}</span>
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-2 text-[10px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300"><span className="h-2 w-2 rounded-full bg-red-600" /> {t("mapa.realSociedad")}</span>
        <span className="ml-auto rounded-full bg-slate-900 px-3 py-2 text-[10px] font-extrabold text-white dark:bg-white dark:text-slate-900">{eventos.length} {t("mapa.ubicaciones")}</span>
        <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-2 text-[10px] font-bold text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
          {googleAvailable ? "Google Maps" : "OpenStreetMap"}
        </span>
      </div>

      {error ? (
        <div className="card p-6 text-center">
          <p className="text-sm text-red-600">{t("common.error")}</p>
          <button onClick={recargar} className="mt-2 text-xs font-bold text-orange-600 underline">Reintentar</button>
        </div>
      ) : (
        <div className="card overflow-hidden p-1.5" style={{ height: "min(68vh, 760px)", minHeight: 420 }}>
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-[3px] border-orange-200 border-t-orange-600" />
            </div>
          ) : (
            googleAvailable && googleKey ? (
              <GoogleMapView
                apiKey={googleKey}
                eventos={eventos}
                dark={dark}
                onOpenEvento={onOpenEvento}
                onError={handleGoogleError}
              />
            ) : (
              <MapContainer center={[43.310, -1.995]} zoom={13} className="h-full w-full rounded-[1.1rem]">
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <AjustarVista eventos={eventos} />
                {eventos.map((e) => (
                  <Marker
                    key={e.id}
                    position={[e.coords.lat, e.coords.lon]}
                    icon={iconoEvento(e)}
                    eventHandlers={{ click: () => onOpenEvento?.(e) }}
                  >
                    <Popup>
                      <div className="text-sm space-y-1" style={{ minWidth: 180 }}>
                        <p className="font-bold">{e.titulo}</p>
                        <p className="text-xs text-slate-600">📍 {e.lugar}</p>
                        {e.recinto && e.recinto.toLocaleLowerCase() !== e.lugar?.toLocaleLowerCase() && (
                          <p className="text-xs text-slate-600">🏛 {e.recinto}</p>
                        )}
                        <p className="text-xs text-slate-600">🕒 {e.fecha} · {e.hora}</p>
                        <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          e.gratis ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"
                        }`}>
                          {e.gratis ? t("common.gratis") : e.precio}
                        </span>
                        <p className="text-[10px] text-slate-400">
                          {e.coords.lat.toFixed(5)}, {e.coords.lon.toFixed(5)}
                        </p>
                        {e.coords.fuente && (
                          <p className="text-[10px] text-slate-400">
                            {e.coords.precision === "building" ? t("detalle.recintoVerificado") : t("detalle.ubicacionCoincidente")}
                            {" · "}{e.coords.fuente}
                          </p>
                        )}
                        <p className="pt-1 flex gap-3">
                          <a
                            href={`https://www.openstreetmap.org/directions?to=${e.coords.lat},${e.coords.lon}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-sky-600"
                          >
                            Cómo llegar ↗
                          </a>
                          {e.enlace && (
                            <a href={e.enlace} target="_blank" rel="noreferrer" className="text-xs font-semibold text-orange-600">
                              Ficha ↗
                            </a>
                          )}
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )
          )}
        </div>
      )}

      <p className="text-center text-[11px] text-slate-400">
        {sinCoords ? t("mapa.sinCoordsCount", { count: sinCoords }) : t("mapa.todasConCoords")}
      </p>
    </div>
  );
}
