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
        <div className="animate-spin rounded-full h-8 w-8 border-[3px] border-orange-200 border-t-orange-600" />
      </div>
    );
  }

  if (error || !data?.weather?.hourly) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm text-red-600">{t("common.error")}</p>
        <button onClick={recargar} className="mt-3 text-xs font-bold text-orange-600 underline">Reintentar</button>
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
      <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{t("tiempo.title")}</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 p-7 text-white shadow-xl shadow-blue-500/20">
          <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10 blur-xl" />
          <div className="absolute right-6 top-6 opacity-20"><IconSun className="w-28 h-28" /></div>
          <div className="relative flex items-end justify-between">
            <div>
              <p className="text-7xl font-extrabold leading-none">{temp}°</p>
              <p className="text-sm text-white/80 mt-2">{t("tiempo.temperatura")} · Donostia</p>
            </div>
            <div className="text-right space-y-2">
              <p className="flex items-center justify-end gap-1.5 text-base font-semibold">
                <IconWind className="w-4 h-4" /> {wind} km/h
              </p>
              <p className="flex items-center justify-end gap-1.5 text-base font-semibold">
                <IconDrop className="w-4 h-4" /> {precip} mm
              </p>
            </div>
          </div>
        </div>

        <div className="card p-6 flex flex-col justify-center">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-5">Próximas horas</h3>
          <div className="flex items-end justify-between gap-2">
            {horas.map((h, i) => (
              <div key={h} className="flex flex-col items-center gap-2 flex-1">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{temps[i]}°</span>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-lg overflow-hidden flex items-end h-28">
                  <div
                    className="w-full bg-gradient-to-t from-orange-400 to-amber-400 rounded-t-lg"
                    style={{ height: `${Math.max(15, (temps[i] / maxTemp) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400">{String(h).padStart(2, "0")}:00</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-6">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">🌊 {t("tiempo.oleaje")}</p>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white mt-1">{ola} m</p>
          <p className="text-xs text-slate-400 mt-1">Periodo: {periodo} s · Open-Meteo Marine</p>
        </div>
        <div className="card p-6 md:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{t("tiempo.mareas")}</p>
            <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">estimación</span>
          </div>
          <div className="flex items-end justify-between gap-1 h-24">
            {mareas.map((m) => (
              <div key={m.hora} className="flex flex-col items-center gap-1 flex-1">
                <div className="w-full bg-sky-100 dark:bg-sky-900 rounded-t-lg overflow-hidden flex items-end h-16">
                  <div
                    className="w-full bg-sky-500 rounded-t-lg"
                    style={{ height: `${Math.max(10, Math.abs(m.nivel) / 3 * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-400">{m.hora.slice(0, 2)}h</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center">Datos: Open-Meteo · Mareas: estimación armónica M2+S2</p>
    </div>
  );
}
