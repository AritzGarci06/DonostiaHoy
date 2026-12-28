import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import EventoCard from "./EventoCard.jsx";
import { IconStar, IconArrow, IconCalendar } from "./icons.jsx";
import { getFavoritos } from "../lib/favoritos.js";
import { getPreviousFavoriteEvents, useFetch } from "../lib/useApi.js";
import { descargarAgendaICS } from "../lib/calendar.js";

export default function Favoritos({ onOpenEvento, onNavigate }) {
  const { t } = useTranslation();
  const [favs, setFavs] = useState(getFavoritos());
  const { data, offline } = useFetch("/events");
  const previouslySaved = getPreviousFavoriteEvents();
  const stillPublished = new Set((data?.eventos || []).map((event) => event.id));
  const sourcesComplete = Boolean(data && Object.entries(data.sources || {})
    .filter(([name]) => name !== "Tabakalera")
    .every(([, source]) => source.ok));
  const noLongerListed = !offline && sourcesComplete
    ? previouslySaved.filter((event) => favs.includes(event.id) && !stillPublished.has(event.id))
    : [];

  useEffect(() => {
    const actualizar = () => setFavs(getFavoritos());
    window.addEventListener("donostiahoy:favoritos", actualizar);
    return () => window.removeEventListener("donostiahoy:favoritos", actualizar);
  }, []);

  const guardados = (data?.eventos || []).filter((e) => favs.includes(e.id));

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("favoritos.subtitulo")}</p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t("favoritos.title")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("favoritos.cuantos", { count: guardados.length })}</p>
        </div>
        {guardados.length > 0 && (
          <button
            onClick={() => descargarAgendaICS(guardados, "DonostiaHoy-favoritos")}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
          >
            <IconCalendar className="h-4 w-4" /> {t("favoritos.exportar")}
          </button>
        )}
      </div>
      {offline && (
        <p role="status" className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          {t("common.modoSinConexion")}
        </p>
      )}
      {noLongerListed.length > 0 && (
        <aside role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
          <p className="text-sm font-extrabold text-amber-900 dark:text-amber-200">{t("favoritos.eventosYaNoPublicados", { count: noLongerListed.length })}</p>
          <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">{t("favoritos.eventosYaNoPublicadosAyuda")}</p>
          <ul className="mt-3 space-y-2">
            {noLongerListed.map((event) => (
              <li key={event.id} className="text-xs text-amber-900 dark:text-amber-200">
                {event.titulo} · {event.fecha}
                {event.enlace && <a className="ml-2 font-bold underline" href={event.enlace} target="_blank" rel="noreferrer">{t("favoritos.comprobarFuente")}</a>}
              </li>
            ))}
          </ul>
        </aside>
      )}

      {guardados.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[1.4rem] bg-orange-50 text-orange-500 dark:bg-orange-950">
            <IconStar className="w-8 h-8" />
          </div>
          <p className="mt-4 font-extrabold text-slate-800 dark:text-slate-100">{t("favoritos.vacio")}</p>
          <p className="mt-1 text-sm text-slate-400">{t("favoritos.comoGuardar")}</p>
          <button
            onClick={() => onNavigate("eventos")}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-orange-600"
          >
            {t("favoritos.explorar")} <IconArrow className="h-3.5 w-3.5" />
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
