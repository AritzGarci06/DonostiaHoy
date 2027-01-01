import React from "react";
import { useTranslation } from "react-i18next";
import { IconSun, IconWind, IconDrop } from "./icons.jsx";
import { useFetch } from "../lib/useApi.js";

export default function Tiempo() {
  const { t } = useTranslation();
  const { data, error, loading, recargar } = useFetch("/weather");

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-[3px] border-seafoam border-t-ria" />
      </div>
    );
  }

  if (error || !data?.weather?.hourly) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm font-semibold text-signal">{t("common.error")}</p>
        <button onClick={recargar} className="mt-3 text-xs font-bold text-ria underline">Reintentar</button>
      </div>
    );
  }

  const now = new Date().getHours();
  const temp = data.weather.hourly.temperature_2m?.[now] ?? "—";
  const wind = data.weather.hourly.wind_speed_10m?.[now] ?? "—";
  const precip = data.weather.hourly.precipitation?.[now] ?? 0;
  const ola = data.marine?.hourly?.wave_height?.[now] ?? "—";
  const periodo = data.marine?.hourly?.wave_period?.[now] ?? "—";

  const horas = Array.from({ length: 6 }, (_, i) => (now + i) % 24);
  const temps = horas.map((h) => data.weather.hourly.temperature_2m?.[h] ?? 0);
  const maxTemp = Math.max(...temps, 1);
  const mareas = data.mareas?.puntos || [];

  return (
    <div className="space-y-6">
      <h2 className="font-display text-4xl font-extrabold text-ink">{t("tiempo.title")}</h2>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-ria p-7 text-paper">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-display text-7xl font-extrabold leading-none">{temp}°</p>
              <p className="mt-2 text-sm text-paper/80">{t("tiempo.temperatura")} · Donostia</p>
            </div>
            <div className="space-y-2 text-right">
              <p className="flex items-center justify-end gap-1.5 text-base font-semibold">
                <IconWind className="h-4 w-4" /> {wind} km/h
              </p>
              <p className="flex items-center justify-end gap-1.5 text-base font-semibold">
                <IconDrop className="h-4 w-4" /> {precip} mm
              </p>
            </div>
          </div>
          <div className="mt-6 flex justify-end opacity-30"><IconSun className="h-16 w-16" /></div>
        </div>

        <div className="card flex flex-col justify-center p-6">
          <h3 className="font-display mb-5 text-lg font-bold text-ink">Próximas horas</h3>
          <div className="flex items-end justify-between gap-2">
            {horas.map((h, i) => (
              <div key={h} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[11px] font-bold text-ink/65">{temps[i]}°</span>
                <div className="flex h-28 w-full items-end overflow-hidden rounded-t-lg bg-seafoam/40">
                  <div
                    className="w-full rounded-t-lg bg-ria"
                    style={{ height: `${Math.max(15, (temps[i] / maxTemp) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-ink/45">{String(h).padStart(2, "0")}:00</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="card p-6">
          <p className="text-xs font-semibold text-ria">🌊 {t("tiempo.oleaje")}</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-ink">{ola} m</p>
          <p className="mt-1 text-xs text-ink/45">Periodo: {periodo} s · Open-Meteo Marine</p>
        </div>
        <div className="card p-6 md:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold text-ria">{t("tiempo.mareas")}</p>
            <span className="rounded-full bg-signal/15 px-2 py-0.5 text-[10px] font-bold text-ink">estimación</span>
          </div>
          <div className="flex h-24 items-end justify-between gap-1">
            {mareas.map((m) => (
              <div key={m.hora} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-16 w-full items-end overflow-hidden rounded-t-lg bg-seafoam/40">
                  <div
                    className="w-full rounded-t-lg bg-ria"
                    style={{ height: `${Math.max(10, Math.abs(m.nivel) / 3 * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] text-ink/45">{m.hora.slice(0, 2)}h</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-ink/45">Datos: Open-Meteo · Mareas: estimación armónica M2+S2</p>
    </div>
  );
}
