import React from "react";
import { useTranslation } from "react-i18next";
import { IconArrow } from "./icons.jsx";
import { useFetch } from "../lib/useApi.js";

export default function Noticias({ onOpen, showAll = false }) {
  const { t } = useTranslation();
  const { data, error, loading } = useFetch("/news");

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="flex gap-4 rounded-2xl bg-slate-200/70 p-4 dark:bg-slate-800">
            <div className="h-40 w-40 shrink-0 animate-pulse rounded-xl bg-slate-300 dark:bg-slate-700" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-300 dark:bg-slate-700" />
              <div className="h-3 w-full animate-pulse rounded bg-slate-300 dark:bg-slate-700" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-300 dark:bg-slate-700" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !data?.noticias?.length) return null;

  const noticias = showAll ? data.noticias : data.noticias.slice(0, 2);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {noticias.map((noticia, index) => (
        <a
          key={index}
          href={noticia.enlace}
          target="_blank"
          rel="noreferrer"
          className="card group flex gap-4 p-3 transition hover:-translate-y-0.5 sm:p-4"
        >
          {noticia.imagen && (
            <div className="h-40 w-40 shrink-0 overflow-hidden rounded-xl sm:h-44 sm:w-44">
              <img
                src={noticia.imagen}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-orange-600 dark:text-orange-400">
                {noticia.fecha ? new Date(noticia.fecha).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : t("noticias.subtitulo")}
              </p>
              <h3 className="mt-1.5 line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-orange-600 dark:text-white dark:group-hover:text-orange-400 sm:text-base">
                {noticia.titulo}
              </h3>
              {noticia.descripcion && (
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                  {noticia.descripcion}
                </p>
              )}
            </div>
            <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 dark:text-orange-400">
              {t("noticias.leerMas")} <IconArrow className="h-3.5 w-3.5" />
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}