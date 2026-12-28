import React from "react";
import { useTranslation } from "react-i18next";
import { IconArrow } from "./icons.jsx";
import { useFetch } from "../lib/useApi.js";

export default function Noticias({ onOpen, showAll = false }) {
  const { t } = useTranslation();
  const { data, error, loading } = useFetch("/news");

  if (loading) {
    return (
      <div className="space-y-4">
        {[0, 1].map((n) => (
          <div key={n} className="overflow-hidden rounded-2xl bg-slate-200/70 dark:bg-slate-800">
            <div className="h-48 w-full animate-pulse bg-slate-300 dark:bg-slate-700" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-300 dark:bg-slate-700" />
              <div className="h-3 w-full animate-pulse rounded bg-slate-300 dark:bg-slate-700" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !data?.noticias?.length) return null;

  const noticias = showAll ? data.noticias : data.noticias.slice(0, 4);

  return (
    <div className="space-y-4">
      {noticias.map((noticia, index) => (
        <a
          key={index}
          href={noticia.enlace}
          target="_blank"
          rel="noreferrer"
          className="card group block overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
        >
          {noticia.imagen && (
            <div className="relative h-52 w-full overflow-hidden sm:h-60">
              <img
                src={noticia.imagen}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3">
                <p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-orange-300">
                  {noticia.fecha ? new Date(noticia.fecha).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : t("noticias.subtitulo")}
                </p>
                <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-snug text-white sm:text-lg">
                  {noticia.titulo}
                </h3>
              </div>
            </div>
          )}
          <div className="p-4 sm:p-5">
            {!noticia.imagen && (
              <p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-orange-600 dark:text-orange-400">
                {noticia.fecha ? new Date(noticia.fecha).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : t("noticias.subtitulo")}
              </p>
            )}
            {!noticia.imagen && (
              <h3 className="mt-1 text-base font-extrabold leading-snug text-slate-900 dark:text-white sm:text-lg">
                {noticia.titulo}
              </h3>
            )}
            {noticia.descripcion && (
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {noticia.descripcion}
              </p>
            )}
            <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 dark:text-orange-400">
              {t("noticias.leerMas")} <IconArrow className="h-3.5 w-3.5" />
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}