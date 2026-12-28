import React from "react";
import { useTranslation } from "react-i18next";
import { IconArrow } from "./icons.jsx";
import { useFetch } from "../lib/useApi.js";

export default function Noticias({ onOpen, showAll = false }) {
  const { t } = useTranslation();
  const { data, error, loading } = useFetch("/news");

  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
        ))}
      </div>
    );
  }

  if (error || !data?.noticias?.length) return null;

  const noticias = showAll ? data.noticias : data.noticias.slice(0, 4);

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("noticias.subtitulo")}</p>
          <h3 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{t("noticias.title")}</h3>
        </div>
        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
          {data.count}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {noticias.map((noticia, index) => (
          <a
            key={index}
            href={noticia.enlace}
            target="_blank"
            rel="noreferrer"
            className="card group flex gap-3 p-3.5 transition hover:-translate-y-0.5"
          >
            {noticia.imagen && (
              <img
                src={noticia.imagen}
                alt=""
                loading="lazy"
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 group-hover:text-orange-600 dark:text-white dark:group-hover:text-orange-400">
                {noticia.titulo}
              </p>
              {noticia.descripcion && (
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">{noticia.descripcion}</p>
              )}
              <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-orange-600 dark:text-orange-400">
                {t("noticias.leerMas")} <IconArrow className="h-3 w-3" />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}