import React from "react";
import { useTranslation } from "react-i18next";
import { useFetch } from "../lib/useApi.js";

export default function Noticias({ showAll = false }) {
  const { t } = useTranslation();
  const { data, error, loading } = useFetch("/news");

  if (loading) {
    return (
      <div className="divide-y divide-ink/10 border-y border-ink/10">
        {[0, 1].map((n) => (
          <div key={n} className="flex gap-4 py-6 sm:gap-7 sm:py-8">
            <div className="w-[46%] min-h-[230px] shrink-0 animate-pulse rounded-xl bg-seafoam/60 sm:w-[44%] sm:min-h-[270px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-3 py-1">
              <div className="h-3 w-28 animate-pulse rounded bg-seafoam" />
              <div className="h-7 w-full animate-pulse rounded bg-seafoam" />
              <div className="h-7 w-3/4 animate-pulse rounded bg-seafoam" />
              <div className="h-3 w-full animate-pulse rounded bg-seafoam/70" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-seafoam/70" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !data?.noticias?.length) return null;

  const noticias = showAll ? data.noticias : data.noticias.slice(0, 2);

  return (
    <div className="divide-y divide-ink/10 border-y border-ink/10">
      {noticias.map((noticia, index) => (
        <a
          key={index}
          href={noticia.enlace}
          target="_blank"
          rel="noreferrer"
          className="group flex gap-4 py-6 focus-visible:outline-none sm:gap-7 sm:py-8"
        >
          {noticia.imagen ? (
            <div className="w-[46%] min-h-[230px] shrink-0 overflow-hidden rounded-xl bg-seafoam sm:w-[44%] sm:min-h-[270px]">
              <img
                src={noticia.imagen}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex w-[46%] min-h-[230px] shrink-0 items-center justify-center rounded-xl bg-seafoam p-4 sm:w-[44%] sm:min-h-[270px]">
              <span className="font-display text-lg font-bold text-ria">{t("noticias.subtitulo")}</span>
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
            <div>
              <p className="text-xs font-semibold text-ria">
                {noticia.fecha
                  ? new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric" }).format(new Date(noticia.fecha))
                  : t("noticias.subtitulo")}
              </p>
              <h3 className="mt-2 font-display text-xl font-bold leading-[1.15] text-ink group-hover:text-ria sm:text-2xl">
                {noticia.titulo}
              </h3>
              {noticia.descripcion && (
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink/65">
                  {noticia.descripcion}
                </p>
              )}
            </div>
            <span className="mt-4 text-sm font-bold text-ria">
              {t("noticias.leerMas")}
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}
