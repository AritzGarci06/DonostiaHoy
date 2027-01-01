import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import EventoCard from "./EventoCard.jsx";
import { IconStar, IconCalendar } from "./icons.jsx";
import { getFavoritos } from "../lib/favoritos.js";
import { getPreviousFavoriteEvents, useFetch } from "../lib/useApi.js";
import { descargarAgendaICS } from "../lib/calendar.js";
import { eventoEnIdioma } from "../lib/i18nEventos.js";

export default function Favoritos({ onOpenEvento, onNavigate }) {
  const { t, i18n } = useTranslation();
  const [favs, setFavs] = useState(getFavoritos());
  const { data, offline } = useFetch("/events");
  const previouslySaved = getPreviousFavoriteEvents();
  const stillPublished = new Set((data?.eventos || []).map((event) => event.id));
  const sourcesComplete = Boolean(data && Object.entries(data.sources || {})
    .filter(([name]) => name !== "Tabakalera")
    .every(([, source]) => source.ok));
  const noLongerListed = !offline && sourcesComplete
    ? previouslySaved
      .filter((event) => favs.includes(event.id) && !stillPublished.has(event.id))
      .map((event) => eventoEnIdioma(event, i18n.language))
    : [];

  useEffect(() => {
    const actualizar = () => setFavs(getFavoritos());
    window.addEventListener("donostiahoy:favoritos", actualizar);
    return () => window.removeEventListener("donostiahoy:favoritos", actualizar);
  }, []);

  const guardados = (data?.eventos || [])
    .filter((e) => favs.includes(e.id))
    .map((e) => eventoEnIdioma(e, i18n.language));

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-5">
        <div>
          <p className="text-sm font-semibold text-ria">{t("favoritos.subtitulo")}</p>
          <h2 className="font-display mt-1 text-4xl font-extrabold leading-[1.05] text-ink sm:text-5xl">{t("favoritos.title")}</h2>
          <p className="mt-2 text-sm text-ink/65">{t("favoritos.cuantos", { count: guardados.length })}</p>
        </div>
        {guardados.length > 0 && (
          <button
            onClick={() => descargarAgendaICS(guardados, "DonostiaHoy-favoritos")}
            className="inline-flex items-center gap-2 rounded-xl bg-ria px-4 py-3 text-xs font-bold text-paper hover:opacity-90"
          >
            <IconCalendar className="h-4 w-4" /> {t("favoritos.exportar")}
          </button>
        )}
      </div>
      {offline && (
        <p role="status" className="rounded-xl border border-signal/40 bg-signal/10 px-3 py-2 text-xs text-ink">
          {t("common.modoSinConexion")}
        </p>
      )}
      {noLongerListed.length > 0 && (
        <aside role="status" className="rounded-2xl border border-signal/40 bg-signal/10 p-4">
          <p className="text-sm font-bold text-ink">{t("favoritos.eventosYaNoPublicados", { count: noLongerListed.length })}</p>
          <p className="mt-1 text-xs text-ink/70">{t("favoritos.eventosYaNoPublicadosAyuda")}</p>
          <ul className="mt-3 space-y-2">
            {noLongerListed.map((event) => (
              <li key={event.id} className="text-xs text-ink/80">
                {event.titulo} · {event.fecha}
                {event.enlace && <a className="ml-2 font-bold text-ria underline" href={event.enlace} target="_blank" rel="noreferrer">{t("favoritos.comprobarFuente")}</a>}
              </li>
            ))}
          </ul>
        </aside>
      )}

      {guardados.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-seafoam text-ria">
            <IconStar className="w-8 h-8" />
          </div>
          <p className="font-display mt-4 text-xl font-bold text-ink">{t("favoritos.vacio")}</p>
          <p className="mt-1 text-sm text-ink/55">{t("favoritos.comoGuardar")}</p>
          <button
            onClick={() => onNavigate("eventos")}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ria px-4 py-3 text-xs font-bold text-paper hover:opacity-90"
          >
            {t("favoritos.explorar")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {guardados.map((e) => <EventoCard key={e.id} evento={e} onOpen={onOpenEvento} />)}
        </div>
      )}
    </div>
  );
}
