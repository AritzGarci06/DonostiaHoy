import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { IconPin, IconClock, IconTicket, IconStar, IconArrow } from "./icons.jsx";
import { esFavorito, toggleFavorito } from "../lib/favoritos.js";
import { descargarICS, compartirEvento } from "../lib/calendar.js";
import { API_BASE_URL } from "../lib/useApi.js";

export default function EventoDetalle({ evento, onClose, onTogglePlan, isPlanned }) {
  const { t } = useTranslation();
  const [fav, setFav] = useState(esFavorito(evento.id));
  const [mensaje, setMensaje] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [reportEmail, setReportEmail] = useState("");
  const [reportStatus, setReportStatus] = useState("");
  const [reportError, setReportError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);

  if (!evento) return null;

  const manejarFavorito = () => {
    toggleFavorito(evento.id);
    setFav(esFavorito(evento.id));
  };

  const manejarCompartir = async () => {
    const r = await compartirEvento(evento);
    if (r === "copiado") setMensaje(t("detalle.copiado"));
    else if (r === false) setMensaje(t("detalle.noCompartir"));
  };

  const enviarReporte = async (event) => {
    event.preventDefault();
    setReportError("");
    setReportStatus("");
    setReportLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: evento.id,
          title: evento.titulo,
          message: reportMessage,
          email: reportEmail,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || t("detalle.reporteError"));
      setReportStatus(t("detalle.reporteEnviado"));
      setReportMessage("");
      setReportEmail("");
      setReportOpen(false);
    } catch (error) {
      setReportError(error.message || t("detalle.reporteError"));
    } finally {
      setReportLoading(false);
    }
  };

  const updatedLabel = evento.actualizado
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(evento.actualizado))
    : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-auto rounded-t-[2rem] bg-white p-6 shadow-2xl dark:bg-slate-900 sm:rounded-[2rem] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden mx-auto" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-orange-700 dark:bg-orange-950 dark:text-orange-300">{evento.tipo}</span>
            <h3 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">{evento.titulo}</h3>
          </div>
          <button
            onClick={onClose}
            aria-label={t("detalle.cerrar")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
          <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            <IconPin className="w-5 h-5 text-orange-500 shrink-0" />
            <span>
              {evento.lugar}
              {evento.recinto && evento.recinto.toLocaleLowerCase() !== evento.lugar?.toLocaleLowerCase() && (
                <span className="text-slate-400"> · {evento.recinto}</span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            <IconClock className="w-5 h-5 text-orange-500 shrink-0" /> {evento.fecha} · {evento.hora}
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            <IconTicket className="w-5 h-5 text-orange-500 shrink-0" />
            <span className={evento.gratis ? "text-emerald-600 font-semibold" : "font-semibold"}>
              {evento.gratis ? t("common.gratis") : evento.precio}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {t("detalle.fuente")}: {(evento.fuentes || [evento.fuente]).filter(Boolean).join(", ")}{evento.euskaraz ? " · Euskaraz" : ""}
          </p>
          {updatedLabel && <p className="text-[11px] text-slate-400">{t("detalle.actualizado")}: {updatedLabel}</p>}
          {evento.coords?.fuente && (
            <p className="text-[11px] text-slate-400">
              {evento.coords.precision === "building" ? t("detalle.recintoVerificado") : t("detalle.ubicacionCoincidente")}
              {" · "}{evento.coords.fuente}
            </p>
          )}
        </div>

        {evento.descripcion && (
          <p className="mt-5 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">{evento.descripcion}</p>
        )}
        <div className="mt-4 rounded-xl border border-slate-100 px-4 py-3 dark:border-slate-800">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{t("detalle.accesibilidad")}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {evento.accesibilidad || t("detalle.accesibilidadConsultar")}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={manejarFavorito}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 font-extrabold text-xs transition-colors sm:text-sm ${
              fav ? "bg-amber-100 text-amber-700" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            }`}
          >
            <IconStar className="w-4 h-4" fill={fav ? "currentColor" : "none"} />
            {fav ? t("detalle.guardado") : t("detalle.guardar")}
          </button>
          <button
            onClick={() => descargarICS(evento)}
            className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-xs font-extrabold text-white transition-colors hover:bg-orange-600 sm:text-sm"
          >
            {t("detalle.anadirCalendario")}
          </button>
          <button
            onClick={manejarCompartir}
            className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-extrabold text-white transition hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 sm:text-sm"
          >
            {t("detalle.compartir")} <IconArrow className="w-4 h-4" />
          </button>
          <button
            onClick={() => onTogglePlan?.(evento)}
            aria-pressed={Boolean(isPlanned)}
            className={`col-span-2 flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold transition sm:text-sm ${
              isPlanned
                ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                : "border border-teal-200 text-teal-800 hover:bg-teal-50 dark:border-teal-900 dark:text-teal-300 dark:hover:bg-teal-950/40"
            }`}
          >
            {isPlanned ? t("detalle.quitarPlan") : t("detalle.anadirPlan")}
          </button>
          {evento.coords?.lat && evento.coords?.lon && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${evento.coords.lat},${evento.coords.lon}`}
              target="_blank"
              rel="noreferrer"
              className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-xs font-extrabold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 sm:text-sm"
            >
              <IconPin className="h-4 w-4" /> {t("detalle.comoLlegar")}
            </a>
          )}
        </div>

        {mensaje && <p role="status" className="mt-3 text-center text-xs font-semibold text-emerald-600">{mensaje}</p>}
        {reportStatus && <p role="status" className="mt-3 text-center text-xs font-semibold text-emerald-600">{reportStatus}</p>}

        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
          {!reportOpen ? (
            <button
              type="button"
              onClick={() => { setReportOpen(true); setReportStatus(""); setReportError(""); }}
              className="text-xs font-bold text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-orange-600 dark:text-slate-400"
            >
              {t("detalle.reportar")}
            </button>
          ) : (
            <form onSubmit={enviarReporte} className="space-y-3">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">{t("detalle.reportar")}</p>
              <label className="sr-only" htmlFor="event-correction">{t("detalle.descripcionError")}</label>
              <textarea
                id="event-correction"
                required
                minLength={8}
                maxLength={2000}
                rows={3}
                value={reportMessage}
                onChange={(event) => setReportMessage(event.target.value)}
                placeholder={t("detalle.descripcionError")}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 outline-none focus:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <label className="sr-only" htmlFor="report-email">{t("detalle.emailOpcional")}</label>
              <input
                id="report-email"
                type="email"
                value={reportEmail}
                onChange={(event) => setReportEmail(event.target.value)}
                placeholder={t("detalle.emailOpcional")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="flex items-center justify-between gap-3">
                <button type="button" onClick={() => setReportOpen(false)} className="text-xs font-bold text-slate-400">{t("detalle.cancelar")}</button>
                <button type="submit" disabled={reportLoading} className="rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">
                  {reportLoading ? t("ajustes.procesando") : t("detalle.enviarReporte")}
                </button>
              </div>
              {reportError && <p role="alert" className="text-xs text-red-600">{reportError}</p>}
            </form>
          )}
        </div>

        {evento.enlace && (
          <a
            href={evento.enlace}
            target="_blank"
            rel="noreferrer"
            className="block text-center text-sm font-semibold text-orange-600 mt-5 hover:underline"
          >
            {t("detalle.verFicha", { fuente: evento.fuente })} ↗
          </a>
        )}
      </div>
    </div>
  );
}
