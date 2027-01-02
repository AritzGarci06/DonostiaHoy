import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconPin, IconClock, IconTicket, IconStar, IconArrow } from "./icons.jsx";
import { esFavorito, toggleFavorito } from "../lib/favoritos.js";
import { descargarICS, googleCalendarUrl, compartirEvento } from "../lib/calendar.js";
import { enviarReporte } from "../lib/reportes.js";
import { eventoEnIdioma } from "../lib/i18nEventos.js";
import { trapearFoco } from "../lib/foco.js";

export default function EventoDetalle({ evento, onClose, onTogglePlan, isPlanned }) {
  const { t, i18n } = useTranslation();
  const [fav, setFav] = useState(esFavorito(evento.id));
  const [mensaje, setMensaje] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategoria, setReportCategoria] = useState("datos");
  const [reportMessage, setReportMessage] = useState("");
  const [reportEmail, setReportEmail] = useState("");
  const [reportStatus, setReportStatus] = useState("");
  const [reportError, setReportError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);

  const closeRef = useRef(null);
  const sheetRef = useRef(null);

  useEffect(() => {
    if (!evento) return;
    const anterior = document.activeElement;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
      trapearFoco(sheetRef.current, e);
    };
    document.addEventListener("keydown", onKeyDown);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, [evento, onClose]);

  if (!evento) return null;

  const ev = eventoEnIdioma(evento, i18n.language);

  const manejarFavorito = () => {
    toggleFavorito(ev.id);
    setFav(esFavorito(ev.id));
  };

  const manejarCompartir = async () => {
    const r = await compartirEvento(ev);
    if (r === "copiado") setMensaje(t("detalle.copiado"));
    else if (r === false) setMensaje(t("detalle.noCompartir"));
  };

  const enviarReporte = async (event) => {
    event.preventDefault();
    setReportError("");
    setReportStatus("");
    setReportLoading(true);
    try {
      const resultado = await enviarReporte({
        eventId: ev.id,
        title: ev.titulo,
        message: reportMessage,
        email: reportEmail,
        categoria: reportCategoria,
      });
      if (resultado.estado === "pendiente") {
        setReportStatus(t("detalle.reportePendiente"));
      } else {
        setReportStatus(t("detalle.reporteEnviado"));
      }
      setReportMessage("");
      setReportEmail("");
      setReportOpen(false);
    } catch (error) {
      setReportError(error.message || t("detalle.reporteError"));
    } finally {
      setReportLoading(false);
    }
  };

  const updatedLabel = ev.actualizado
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(ev.actualizado))
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ev.titulo}
      className="fixed inset-0 z-50 bg-[#0B1720]/60 flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        className="sheet-enter w-full max-w-xl max-h-[90vh] overflow-auto overscroll-contain rounded-t-2xl bg-surface p-6 text-ink sm:rounded-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 h-1.5 w-12 rounded-full bg-ink/15 sm:hidden mx-auto" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-seafoam px-2.5 py-1 text-xs font-semibold text-ria">{ev.tipo}</span>
            <h3 className="font-display mt-3 text-3xl font-extrabold leading-[1.1] text-ink">{ev.titulo}</h3>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label={t("detalle.cerrar")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-seafoam/60 text-ink/65 transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ria"
          >
            ✕
          </button>
        </div>

        <div className="mt-6 space-y-3 rounded-2xl border border-ink/10 bg-seafoam/30 p-4">
          <div className="flex items-center gap-3 text-sm text-ink/80">
            <IconPin className="w-5 h-5 text-ria shrink-0" />
            <span>
              {ev.lugar}
              {ev.recinto && ev.recinto.toLocaleLowerCase() !== ev.lugar?.toLocaleLowerCase() && (
                <span className="text-ink/45"> · {ev.recinto}</span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-ink/80">
            <IconClock className="w-5 h-5 text-ria shrink-0" /> {ev.fecha} · {ev.hora}
          </div>
          <div className="flex items-center gap-3 text-sm text-ink/80">
            <IconTicket className="w-5 h-5 text-ria shrink-0" />
            <span className={ev.gratis ? "font-bold text-signal" : "font-semibold text-ink"}>
              {ev.gratis ? t("common.gratis") : ev.precio}
            </span>
          </div>
          <p className="text-xs text-ink/45">
            {t("detalle.fuente")}: {(ev.fuentes || [ev.fuente]).filter(Boolean).join(", ")}{ev.euskaraz ? " · Euskaraz" : ""}
          </p>
          {updatedLabel && <p className="text-[11px] text-ink/45">{t("detalle.actualizado")}: {updatedLabel}</p>}
          {ev.coords?.fuente && (
            <p className="text-[11px] text-ink/45">
              {ev.coords.precision === "building" ? t("detalle.recintoVerificado") : t("detalle.ubicacionCoincidente")}
              {" · "}{ev.coords.fuente}
            </p>
          )}
        </div>

        {ev.descripcion && (
          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-ink/75">{ev.descripcion}</p>
        )}
        <div className="mt-4 rounded-xl border border-ink/10 px-4 py-3">
          <p className="text-xs font-semibold text-ria">{t("detalle.accesibilidad")}</p>
          {Array.isArray(ev.accesibilidadInfo) && ev.accesibilidadInfo.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {ev.accesibilidadInfo.map((clave) => (
                <span key={clave} className="rounded-full bg-seafoam px-2.5 py-1 text-xs font-semibold text-ria">
                  {t(`detalle.accesibilidad_${clave}`)}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-ink/65">
              {ev.accesibilidad || t("detalle.accesibilidadConsultar")}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setReportCategoria("accesibilidad");
              setReportOpen(true);
              setReportStatus("");
              setReportError("");
            }}
            className="mt-3 text-xs font-bold text-ria underline underline-offset-4"
          >
            {t("detalle.avisarAccesibilidad")}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={manejarFavorito}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-colors sm:text-sm ${
              fav ? "bg-seafoam text-ria" : "border border-ink/10 text-ink/70 hover:border-ria hover:text-ria"
            }`}
          >
            <IconStar className="w-4 h-4" fill={fav ? "currentColor" : "none"} />
            {fav ? t("detalle.guardado") : t("detalle.guardar")}
          </button>
          {googleCalendarUrl(ev) ? (
            <a
              href={googleCalendarUrl(ev)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-ria py-3 text-xs font-bold text-paper sm:text-sm"
            >
              {t("detalle.calendarioGoogle")}
            </a>
          ) : (
            <button
              onClick={() => descargarICS(ev)}
              className="flex items-center justify-center gap-2 rounded-xl bg-ria py-3 text-xs font-bold text-paper sm:text-sm"
            >
              {t("detalle.calendarioApple")}
            </button>
          )}
          {googleCalendarUrl(ev) && (
            <button
              onClick={() => descargarICS(ev)}
              className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-ink/10 py-3 text-xs font-bold text-ink/80 transition hover:border-ria hover:text-ria sm:text-sm"
            >
              {t("detalle.calendarioApple")}
            </button>
          )}
          <button
            onClick={manejarCompartir}
            className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-ink py-3 text-xs font-bold text-paper sm:text-sm"
          >
            {t("detalle.compartir")} <IconArrow className="w-4 h-4" />
          </button>
          <button
            onClick={() => onTogglePlan?.(ev)}
            aria-pressed={Boolean(isPlanned)}
            className={`col-span-2 flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition sm:text-sm ${
              isPlanned
                ? "bg-seafoam text-ria"
                : "border border-ria/40 text-ria hover:bg-seafoam/50"
            }`}
          >
            {isPlanned ? t("detalle.quitarPlan") : t("detalle.anadirPlan")}
          </button>
          {ev.coords?.lat && ev.coords?.lon && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${ev.coords.lat},${ev.coords.lon}`}
              target="_blank"
              rel="noreferrer"
              className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-ink/10 py-3 text-xs font-bold text-ink/80 transition hover:border-ria hover:text-ria sm:text-sm"
            >
              <IconPin className="h-4 w-4" /> {t("detalle.comoLlegar")}
            </a>
          )}
        </div>

        {mensaje && <p role="status" className="mt-3 text-center text-xs font-semibold text-ria">{mensaje}</p>}
        {reportStatus && <p role="status" className="mt-3 text-center text-xs font-semibold text-ria">{reportStatus}</p>}

        <div className="mt-5 border-t border-ink/10 pt-4">
          {!reportOpen ? (
            <button
              type="button"
              onClick={() => { setReportCategoria("datos"); setReportOpen(true); setReportStatus(""); setReportError(""); }}
              className="text-xs font-bold text-ink/55 underline underline-offset-4 hover:text-ria"
            >
              {t("detalle.reportar")}
            </button>
          ) : (
            <form onSubmit={enviarReporte} className="space-y-3">
              <p className="text-xs font-bold text-ink">{t("detalle.reportar")}</p>
              <fieldset className="flex flex-wrap gap-2">
                <legend className="sr-only">{t("detalle.reporteCategoria")}</legend>
                {["datos", "accesibilidad"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={reportCategoria === cat}
                    onClick={() => setReportCategoria(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      reportCategoria === cat ? "bg-ria text-paper" : "border border-ink/10 text-ink/65"
                    }`}
                  >
                    {t(`detalle.reporteCat_${cat}`)}
                  </button>
                ))}
              </fieldset>
              <label className="sr-only" htmlFor="event-correction">{t("detalle.descripcionError")}</label>
              <textarea
                id="event-correction"
                required
                minLength={8}
                maxLength={2000}
                rows={3}
                value={reportMessage}
                onChange={(event) => setReportMessage(event.target.value)}
                placeholder={reportCategoria === "accesibilidad" ? t("detalle.reporteAccesibilidadPlaceholder") : t("detalle.descripcionError")}
                className="w-full resize-y rounded-xl border border-ink/10 bg-seafoam/30 p-3 text-xs text-ink outline-none focus:border-ria"
              />
              <label className="sr-only" htmlFor="report-email">{t("detalle.emailOpcional")}</label>
              <input
                id="report-email"
                type="email"
                value={reportEmail}
                onChange={(event) => setReportEmail(event.target.value)}
                placeholder={t("detalle.emailOpcional")}
                className="w-full rounded-xl border border-ink/10 bg-seafoam/30 px-3 py-2.5 text-xs text-ink outline-none focus:border-ria"
              />
              <div className="flex items-center justify-between gap-3">
                <button type="button" onClick={() => setReportOpen(false)} className="text-xs font-bold text-ink/45">{t("detalle.cancelar")}</button>
                <button type="submit" disabled={reportLoading} className="rounded-xl bg-ria px-4 py-2.5 text-xs font-bold text-paper disabled:opacity-50">
                  {reportLoading ? t("ajustes.procesando") : t("detalle.enviarReporte")}
                </button>
              </div>
              {reportError && <p role="alert" className="text-xs font-semibold text-signal">{reportError}</p>}
            </form>
          )}
        </div>

        {ev.enlace && (
          <a
            href={ev.enlace}
            target="_blank"
            rel="noreferrer"
            className="mt-5 block text-center text-sm font-semibold text-ria hover:underline"
          >
            {t("detalle.verFicha", { fuente: ev.fuente })}
          </a>
        )}
      </div>
    </div>
  );
}
