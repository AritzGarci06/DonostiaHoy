import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconTicket, IconPin, IconClock, IconStar } from "./icons.jsx";
import { esFavorito, toggleFavorito } from "../lib/favoritos.js";

export default function EventoCard({ evento, onOpen, distanceKm }) {
  const { t } = useTranslation();
  const [fav, setFav] = useState(() => esFavorito(evento.id));

  useEffect(() => {
    const actualizar = () => setFav(esFavorito(evento.id));
    window.addEventListener("donostiahoy:favoritos", actualizar);
    return () => window.removeEventListener("donostiahoy:favoritos", actualizar);
  }, [evento.id]);

  return (
    <article className="card group flex items-start gap-3.5 p-4 sm:gap-4 sm:p-5">
      <div
        onClick={() => onOpen(evento)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(evento);
          }
        }}
        role="button"
        tabIndex={0}
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3.5 rounded-xl outline-none sm:gap-4"
      >
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] transition-colors sm:h-12 sm:w-12 ${
          evento.gratis
            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400"
            : "bg-orange-50 text-orange-600 dark:bg-orange-950 dark:text-orange-400"
        }`}>
          <IconTicket className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 pr-1 text-[13px] font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-orange-600 dark:text-white dark:group-hover:text-orange-400 sm:text-sm">
            {evento.titulo}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <IconPin className="h-3 w-3" />
              {evento.lugar}
              {evento.recinto && evento.recinto.toLocaleLowerCase() !== evento.lugar?.toLocaleLowerCase() && (
                <span className="text-slate-400">· {evento.recinto}</span>
              )}
            </span>
            <span className="flex items-center gap-1"><IconClock className="h-3 w-3" />{evento.hora}</span>
            {Number.isFinite(distanceKm) && (
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              {evento.tipo}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">{evento.fuente}</span>
            {evento.euskaraz && <span className="rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] text-green-700 dark:bg-green-950 dark:text-green-400">EU</span>}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
          evento.gratis
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
            : "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400"
        }`}>
          {evento.gratis ? t("common.gratis") : evento.precio}
        </span>
        <button
          onClick={() => { const ids = toggleFavorito(evento.id); setFav(ids.includes(evento.id)); }}
          aria-label={fav ? t("eventos.quitarFavorito") : t("eventos.guardarFavorito")}
          aria-pressed={fav}
          className={`rounded-xl p-2 transition-colors ${fav ? "bg-amber-50 text-amber-500 dark:bg-amber-950/60" : "text-slate-300 hover:bg-amber-50 hover:text-amber-400 dark:text-slate-600 dark:hover:bg-amber-950/50"}`}
        >
          <IconStar className="h-4 w-4" fill={fav ? "currentColor" : "none"} />
        </button>
      </div>
    </article>
  );
}
