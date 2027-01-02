import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconPin, IconClock, IconStar } from "./icons.jsx";
import { esFavorito, toggleFavorito } from "../lib/favoritos.js";
import { eventoEnIdioma } from "../lib/i18nEventos.js";
import { minutosRestantes } from "../lib/enCurso.js";

function fechaBloque(evento, idioma) {
  const iso = evento.fecha || evento.fechas?.[0];
  if (!iso) return null;
  const fecha = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return null;
  const mes = new Intl.DateTimeFormat(idioma || "es", { month: "short" })
    .format(fecha)
    .replace(/\.$/, "");
  return {
    dia: String(fecha.getDate()).padStart(2, "0"),
    mes: mes.charAt(0).toUpperCase() + mes.slice(1),
  };
}

export default function EventoCard({ evento, onOpen, distanceKm }) {
  const { t, i18n } = useTranslation();
  const ev = eventoEnIdioma(evento, i18n.language);
  const [fav, setFav] = useState(() => esFavorito(ev.id));
  const fecha = fechaBloque(evento, i18n.language);

  useEffect(() => {
    const actualizar = () => setFav(esFavorito(ev.id));
    window.addEventListener("donostiahoy:favoritos", actualizar);
    return () => window.removeEventListener("donostiahoy:favoritos", actualizar);
  }, [ev.id]);

  return (
    <article className="card card-interactive group flex items-start gap-3 p-4 sm:gap-4 sm:p-5">
      <div
        onClick={() => onOpen(ev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(ev);
          }
        }}
        role="button"
        tabIndex={0}
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3.5 rounded-xl outline-none sm:gap-4"
      >
        {fecha && (
          <div className="flex w-[52px] shrink-0 flex-col items-center border-r border-ink/10 pr-3.5 text-center sm:w-16 sm:pr-4">
            <span className="font-display text-2xl font-extrabold leading-none text-ink sm:text-3xl">{fecha.dia}</span>
            <span className="mt-1 text-[11px] font-semibold text-ria">{fecha.mes}</span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="font-display line-clamp-2 pr-1 text-base font-bold leading-snug text-ink group-hover:text-ria sm:text-lg">
            {ev.titulo}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/65">
            <span className="flex items-center gap-1">
              <IconPin className="h-3 w-3 shrink-0 text-ria" />
              {ev.lugar}
              {ev.recinto && ev.recinto.toLocaleLowerCase() !== ev.lugar?.toLocaleLowerCase() && (
                <span className="text-ink/45">· {ev.recinto}</span>
              )}
            </span>
            <span className="flex items-center gap-1"><IconClock className="h-3 w-3 shrink-0 text-ria" />{ev.hora}</span>
            {Number.isFinite(distanceKm) && (
              <span className="rounded-full bg-seafoam px-2 py-0.5 text-[10px] font-bold text-ria">
                {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {minutosRestantes(ev) !== null && (
              <span className="rounded-full bg-signal px-2 py-0.5 text-[10px] font-bold text-ink">
                {t("eventos.terminaEn", { min: minutosRestantes(ev) })}
              </span>
            )}
            <span className="rounded-full bg-seafoam/60 px-2 py-0.5 text-[11px] text-ink/70">{ev.tipo}</span>
            <span className="text-[11px] text-ink/45">{ev.fuente}</span>
            {ev.euskaraz && <span className="rounded-full bg-ria px-1.5 py-0.5 text-[10px] font-bold text-paper">EU</span>}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold sm:text-[11px] ${
          ev.gratis
            ? "bg-signal text-ink"
            : "border border-ink/10 text-ink/70"
        }`}>
          {ev.gratis ? t("common.gratis") : ev.precio}
        </span>
        <button
          onClick={() => { const ids = toggleFavorito(ev.id); setFav(ids.includes(ev.id)); }}
          aria-label={fav ? t("eventos.quitarFavorito") : t("eventos.guardarFavorito")}
          aria-pressed={fav}
          className={`rounded-xl p-2 transition-colors ${fav ? "bg-seafoam text-ria" : "text-ink/30 hover:text-ria"}`}
        >
          <IconStar className="h-4 w-4" fill={fav ? "currentColor" : "none"} />
        </button>
      </div>
    </article>
  );
}
