import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { trapearFoco } from "../lib/foco.js";

export default function NoticiaDetalle({ noticia, onClose }) {
  const { t, i18n } = useTranslation();
  const cerrarRef = useRef(null);
  const sheetRef = useRef(null);
  const [compartido, setCompartido] = useState(false);

  useEffect(() => {
    if (!noticia) return;
    setCompartido(false);
    const anterior = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cerrarRef.current?.focus();
    const onKey = (evento) => {
      if (evento.key === "Escape") onClose();
      trapearFoco(sheetRef.current, evento);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      anterior?.focus?.();
    };
  }, [noticia, onClose]);

  if (!noticia) return null;

  let fecha = "";
  try {
    fecha = new Intl.DateTimeFormat(i18n.language || "es", {
      day: "numeric", month: "long", year: "numeric",
    }).format(new Date(noticia.fecha));
  } catch {}

  const puedeCompartir = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function compartir() {
    try {
      await navigator.share({
        title: noticia.titulo,
        text: noticia.descripcion,
        url: noticia.enlace,
      });
      setCompartido(true);
    } catch {}
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1720]/60 p-0 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={noticia.titulo}
        className="sheet-enter overscroll-contain max-h-[92vh] w-full max-w-2xl overflow-auto rounded-t-2xl bg-surface p-5 text-ink sm:rounded-2xl sm:p-8"
        onClick={(evento) => evento.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <p className="text-xs font-semibold text-ria">
            {fecha && <>{fecha} · </>}
            {t("noticias.fuente")}
          </p>
          <button
            ref={cerrarRef}
            type="button"
            onClick={onClose}
            aria-label={t("noticias.cerrar")}
            className="shrink-0 rounded-full bg-seafoam/60 px-3 py-1.5 text-sm font-bold text-ink/70 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ria"
          >
            ✕
          </button>
        </div>

        {noticia.imagen ? (
          <img
            src={noticia.imagen}
            alt=""
            width={800}
            height={500}
            className="mt-4 h-56 w-full rounded-xl bg-seafoam object-cover sm:h-72"
          />
        ) : (
          <div className="mt-4 flex h-56 w-full items-center justify-center rounded-xl bg-seafoam sm:h-72">
            <span className="font-display text-lg font-bold text-ria">{t("noticias.subtitulo")}</span>
          </div>
        )}

        <h2
          className="font-display mt-5 text-2xl font-extrabold leading-[1.12] text-ink sm:text-3xl"
          style={{ textWrap: "balance" }}
        >
          {noticia.titulo}
        </h2>
        {noticia.descripcion && (
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink/75">{noticia.descripcion}</p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <a
            href={noticia.enlace}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-xl bg-ria px-4 py-3 text-sm font-bold text-paper hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ria focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            {t("noticias.abrirFuente")}
          </a>
          {puedeCompartir && (
            <button
              type="button"
              onClick={compartir}
              className="inline-flex items-center justify-center rounded-xl border border-ink/10 px-4 py-3 text-sm font-bold text-ink/80 hover:border-ria hover:text-ria focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ria focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              {t("noticias.compartir")}
            </button>
          )}
        </div>
        {compartido && (
          <p role="status" aria-live="polite" className="mt-3 text-xs font-semibold text-ria">
            {t("noticias.compartido")}
          </p>
        )}
      </div>
    </div>
  );
}
