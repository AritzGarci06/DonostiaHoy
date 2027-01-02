import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetch } from "../lib/useApi.js";
import NoticiaDetalle from "./NoticiaDetalle.jsx";

export default function Noticias({ showAll = false }) {
  const { t, i18n } = useTranslation();
  const [limite, setLimite] = useState(12);
  const { data, loading, error } = useFetch(showAll ? `/news?limit=${limite}` : "/news?limit=2");
  const [noticiaActiva, setNoticiaActiva] = useState(null);

  if (loading) {
    return (
      <div className="divide-y divide-ink/10 border-y border-ink/10" aria-busy="true">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4 py-6 sm:gap-7 sm:py-8">
            <div className="h-[230px] w-[46%] shrink-0 animate-pulse rounded-xl bg-seafoam/60 sm:h-[270px] sm:w-[44%]" />
            <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
              <div className="space-y-3">
                <div className="h-3 w-24 animate-pulse rounded bg-seafoam/60" />
                <div className="h-6 w-4/5 animate-pulse rounded bg-seafoam/60" />
                <div className="h-4 w-full animate-pulse rounded bg-seafoam/60" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-seafoam/60" />
              </div>
              <div className="h-4 w-20 animate-pulse rounded bg-seafoam/60" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !data?.noticias?.length) return null;

  const noticias = showAll ? data.noticias : data.noticias.slice(0, 2);
  const puedeCargarMas = showAll && noticias.length >= limite && limite < 100;
  const idioma = String(i18n.language || "es").split("-")[0];
  const formatearFecha = (iso) => {
    try {
      return new Intl.DateTimeFormat(i18n.language || "es", {
        day: "numeric", month: "long", year: "numeric",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <>
      {idioma !== "es" && <p className="mb-3 text-xs text-ink/55">{t("noticias.idiomaOriginal")}</p>}
      <div className="divide-y divide-ink/10 border-y border-ink/10">
        {noticias.map((noticia, index) => (
          <button
            key={noticia.enlace || index}
            type="button"
            onClick={() => setNoticiaActiva(noticia)}
            className="group flex w-full gap-4 py-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ria focus-visible:ring-offset-2 focus-visible:ring-offset-paper sm:gap-7 sm:py-8"
          >
            {noticia.imagen ? (
              <div className="w-[46%] min-h-[230px] shrink-0 overflow-hidden rounded-xl bg-seafoam sm:w-[44%] sm:min-h-[270px]">
                <img
                  src={noticia.imagen}
                  alt=""
                  width={800}
                  height={600}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex w-[46%] min-h-[230px] shrink-0 items-center justify-center rounded-xl bg-seafoam p-4 text-center sm:w-[44%] sm:min-h-[270px]">
                <span className="font-display text-lg font-bold text-ria">{t("noticias.subtitulo")}</span>
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
              <div>
                <p className="text-xs font-semibold text-ria">{formatearFecha(noticia.fecha)}</p>
                <h3
                  className="font-display mt-2 text-xl font-bold leading-[1.15] text-ink group-hover:text-ria sm:text-2xl"
                  style={{ textWrap: "balance" }}
                >
                  {noticia.titulo}
                </h3>
                {noticia.descripcion && (
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink/65">{noticia.descripcion}</p>
                )}
              </div>
              <span className="mt-4 text-sm font-bold text-ria">{t("noticias.leerMas")}</span>
            </div>
          </button>
        ))}
      </div>
      {puedeCargarMas && (
        <button
          type="button"
          onClick={() => setLimite((n) => Math.min(100, n + 12))}
          className="mt-6 w-full rounded-xl border border-ink/10 bg-surface px-4 py-3 text-sm font-bold text-ria hover:border-ria/45"
        >
          {t("noticias.cargarMas")}
        </button>
      )}
      <NoticiaDetalle noticia={noticiaActiva} onClose={() => setNoticiaActiva(null)} />
    </>
  );
}
