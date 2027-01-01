import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useFetch } from "../lib/useApi.js";
import GoogleMapView from "./GoogleMapView.jsx";

function iconoEvento(evento) {
  const color = evento.esReal ? "#B91C1C" : evento.gratis ? "#F26430" : "#0E6F66";
  const inner = evento.esReal
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10l4-3Z"/></svg>'
    : '<div style="width:10px;height:10px;border-radius:50%;background:#fff"></div>';
  return L.divIcon({
    className: "",
    html: `<div style="width:32px;height:32px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 4px 12px rgba(16,36,46,.22)">${inner}</div>`,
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/10 pb-5">
        <div>
          <p className="text-sm font-semibold text-ria">{t("mapa.subtitulo")}</p>
          <h2 className="font-display mt-1 text-4xl font-extrabold leading-[1.05] text-ink sm:text-5xl">{t("mapa.title")}</h2>
          <p className="mt-2 text-sm text-ink/65">{t("mapa.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={fecha || ""}
            onChange={(e) => setFecha(e.target.value || null)}
            aria-label={t("eventos.filtrarFecha")}
            className="rounded-xl border border-ink/10 bg-surface px-3 py-2.5 text-xs font-semibold text-ink focus:border-ria"
          />
          {fecha && (
            <button onClick={() => setFecha(null)} className="rounded-xl px-3 py-2 text-xs font-bold text-ria hover:text-ink">
              {t("mapa.todos")}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-surface/80 px-3 py-2 text-xs font-semibold text-ink/65">
          <span className="h-2 w-2 rounded-full bg-signal" /> {t("eventos.gratis")}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-surface/80 px-3 py-2 text-xs font-semibold text-ink/65">
          <span className="h-2 w-2 rounded-full bg-ria" /> {t("eventos.dePago")}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-surface/80 px-3 py-2 text-xs font-semibold text-ink/65">
          <span className="h-2 w-2 rounded-full bg-red-600" /> {t("mapa.realSociedad")}
        </span>
        <span className="ml-auto rounded-full bg-ria px-3 py-2 text-xs font-bold text-paper">{eventos.length} {t("mapa.ubicaciones")}</span>
        <span className="rounded-full border border-ink/10 bg-surface/80 px-3 py-2 text-xs font-semibold text-ink/65">
          {googleAvailable ? "Google Maps" : "OpenStreetMap"}
        </span>
      </div>

      {error ? (
        <div className="card p-6 text-center">
          <p className="text-sm font-semibold text-signal">{t("common.error")}</p>
          <button onClick={recargar} className="mt-2 text-xs font-bold text-ria underline">Reintentar</button>
        </div>
      ) : (
        <div className="card overflow-hidden p-1.5" style={{ height: "min(68vh, 760px)", minHeight: 420 }}>
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-[3px] border-seafoam border-t-ria" />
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
              <MapContainer center={[43.310, -1.995]} zoom={13} className="h-full w-full rounded-xl">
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
                      <div className="space-y-1 text-sm text-ink" style={{ minWidth: 180 }}>
                        <p className="font-display font-bold">{e.titulo}</p>
                        <p className="text-xs text-ink/65">📍 {e.lugar}</p>
                        {e.recinto && e.recinto.toLocaleLowerCase() !== e.lugar?.toLocaleLowerCase() && (
                          <p className="text-xs text-ink/65">🏛 {e.recinto}</p>
                        )}
                        <p className="text-xs text-ink/65">🕒 {e.fecha} · {e.hora}</p>
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          e.gratis ? "bg-signal text-ink" : "border border-ink/10 text-ink/70"
                        }`}>
                          {e.gratis ? t("common.gratis") : e.precio}
                        </span>
                        <p className="text-[10px] text-ink/45">
                          {e.coords.lat.toFixed(5)}, {e.coords.lon.toFixed(5)}
                        </p>
                        {e.coords.fuente && (
                          <p className="text-[10px] text-ink/45">
                            {e.coords.precision === "building" ? t("detalle.recintoVerificado") : t("detalle.ubicacionCoincidente")}
                            {" · "}{e.coords.fuente}
                          </p>
                        )}
                        <p className="flex gap-3 pt-1">
                          <a
                            href={`https://www.openstreetmap.org/directions?to=${e.coords.lat},${e.coords.lon}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-ria"
                          >
                            Cómo llegar
                          </a>
                          {e.enlace && (
                            <a href={e.enlace} target="_blank" rel="noreferrer" className="text-xs font-semibold text-ria">
                              Ficha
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

      <p className="text-center text-[11px] text-ink/45">
        {sinCoords ? t("mapa.sinCoordsCount", { count: sinCoords }) : t("mapa.todasConCoords")}
      </p>
    </div>
  );
}
