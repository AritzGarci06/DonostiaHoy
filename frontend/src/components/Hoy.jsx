import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { IconSun, IconWind, IconPin, IconArrow, IconSparkles, IconTicket, IconCalendar } from "./icons.jsx";
import EventoCard from "./EventoCard.jsx";
import Noticias from "./Noticias.jsx";
import { useFetch, hoyISO, sumarDias } from "../lib/useApi.js";
import { rutaGoogleMaps } from "../lib/geo.js";

export default function Hoy({
  fecha, setFecha, onOpenEvento, onNavigate, preferences, planIds = [], onTogglePlan,
}) {
  const { t, i18n } = useTranslation();
  const [modoRuta, setModoRuta] = useState("walking");
  const hoy = hoyISO();
  const f = fecha || hoy;
  const { data: evData, error: evError, loading: evLoading, recargar: recargarEv, offline: eventosOffline } = useFetch(`/events?fecha=${f}`);
  const { data: clima, error: wError, loading: wLoading, recargar: recargarW } = useFetch("/weather");

  const now = new Date().getHours();
  const temp = clima?.weather?.hourly?.temperature_2m?.[now] ?? "—";
  const wind = clima?.weather?.hourly?.wind_speed_10m?.[now] ?? "—";
  const ola = clima?.marine?.hourly?.wave_height?.[now] ?? "—";
  const eventos = evData?.eventos || [];
  const gratuitos = eventos.filter((e) => e.gratis).length;
  const intereses = preferences?.categorias || [];
  const recomendados = (intereses.length
    ? eventos.filter((evento) => intereses.includes(evento.tipo))
    : eventos.filter((evento) => evento.gratis)
  ).slice(0, 2);
  const planDelDia = eventos
    .filter((evento) => planIds.includes(evento.id))
    .sort((a, b) => String(a.hora || "").localeCompare(String(b.hora || "")));
  const urlRuta = rutaGoogleMaps(planDelDia, modoRuta);
  const paradasConCoords = planDelDia.filter((evento) => evento.coords?.lat && evento.coords?.lon).length;
  const opciones = [
    { value: hoy, label: t("hoy.hoy") },
    { value: sumarDias(hoy, 1), label: t("hoy.manana") },
    { value: sumarDias(hoy, 2), label: t("hoy.pasado") },
  ];
  const fechaLarga = new Intl.DateTimeFormat(i18n.language, {
    weekday: "long", day: "numeric", month: "long",
  }).format(new Date(`${f}T12:00:00`));

  return (
    <div className="space-y-7 lg:space-y-9">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#132b36] text-white shadow-[0_24px_70px_rgba(15,35,45,.18)]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_10%,rgba(56,189,148,.36),transparent_38%),linear-gradient(115deg,#102b36_0%,#183b43_52%,#284b4b_100%)]" />
        <div className="absolute -right-24 -bottom-40 -z-10 h-[28rem] w-[28rem] rounded-full border border-white/10" />
        <div className="absolute -right-10 -bottom-24 -z-10 h-[19rem] w-[19rem] rounded-full border border-white/10" />
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.2fr_.8fr] lg:items-center lg:p-11">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.16em] text-white/85 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,.8)]" />
              {t("hoy.subtitle")}
            </span>
            <p className="mt-5 text-sm font-semibold capitalize text-emerald-100/75">{fechaLarga}</p>
            <h2 className="mt-2 max-w-xl text-[2.4rem] font-extrabold leading-[1.05] tracking-[-.045em] sm:text-5xl">
              {t("hoy.title")}
              <span className="text-emerald-300">.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/70 sm:text-base">
              {t("hoy.heroTexto")}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate("eventos")}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-400 px-4 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-orange-950/20 transition hover:-translate-y-0.5 hover:bg-orange-300"
              >
                {t("hoy.verTodos")} <IconArrow className="h-4 w-4" />
              </button>
              <button
                onClick={() => onNavigate("mapa")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/15"
              >
                <IconPin className="h-4 w-4" /> {t("nav.mapa")}
              </button>
            </div>
          </div>

          <div className="relative rounded-[1.6rem] border border-white/15 bg-white/[.09] p-5 backdrop-blur-md sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-white/55">{t("hoy.tiempo")}</p>
                <p className="mt-2 text-6xl font-extrabold leading-none tracking-[-.06em]">
                  {wLoading ? "—" : temp}<span className="text-3xl align-top">°</span>
                </p>
                <p className="mt-2 text-xs text-white/65">{t("hoy.donostiaHoy")}</p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-300/15 text-amber-200">
                <IconSun className="h-8 w-8" />
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-black/10 px-3.5 py-3">
                <div className="flex items-center gap-2 text-white/80">
                  <IconWind className="h-4 w-4 text-emerald-200" />
                  <span className="text-sm font-bold">{wLoading ? "—" : wind} <small className="text-[10px] font-medium text-white/55">km/h</small></span>
                </div>
                <p className="mt-1 text-[10px] text-white/50">{t("tiempo.viento")}</p>
              </div>
              <div className="rounded-xl bg-black/10 px-3.5 py-3">
                <div className="flex items-center gap-2 text-white/80">
                  <span className="text-base leading-none">〰</span>
                  <span className="text-sm font-bold">{wLoading ? "—" : ola}<small className="text-[10px] font-medium text-white/55"> m</small></span>
                </div>
                <p className="mt-1 text-[10px] text-white/50">{t("tiempo.oleaje")}</p>
              </div>
            </div>
            {wError && (
              <button onClick={recargarW} className="mt-3 text-[10px] font-bold text-amber-200 underline underline-offset-2">
                {t("hoy.reintentarTiempo")}
              </button>
            )}
          </div>
        </div>
      </section>

      <section aria-label={t("hoy.seleccionaFecha")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("hoy.planesCerca")}</p>
            <h3 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{t("hoy.eligeDia")}</h3>
          </div>
          <div className="flex items-center gap-1 self-start rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 sm:self-auto">
            {opciones.map((opcion) => {
              const activa = opcion.value === f;
              const dia = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short" })
                .format(new Date(`${opcion.value}T12:00:00`));
              return (
                <button
                  key={opcion.value}
                  onClick={() => setFecha(opcion.value)}
                  aria-pressed={activa}
                  className={`min-w-[78px] rounded-xl px-3 py-2 text-left transition ${
                    activa ? "bg-slate-900 text-white shadow-md dark:bg-white dark:text-slate-900" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="block text-[10px] font-bold">{opcion.label}</span>
                  <span className={`mt-0.5 block text-[9px] font-semibold capitalize ${activa ? "text-white/60 dark:text-slate-500" : "text-slate-400"}`}>{dia}</span>
                </button>
              );
            })}
            <label className="relative ml-1 flex h-[52px] w-[54px] cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-orange-50 hover:text-orange-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-orange-950">
              <IconCalendar className="h-5 w-5" />
              <span className="sr-only">{t("hoy.otraFecha")}</span>
              <input
                aria-label={t("hoy.otraFecha")}
                type="date"
                value={f}
                onChange={(e) => setFecha(e.target.value || null)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
        </div>
      </section>

      {recomendados.length > 0 && (
        <section>
          <div className="mb-3">
            <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("hoy.personalizado")}</p>
            <h3 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{t("hoy.recomendados")}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {intereses.length ? t("hoy.segunIntereses") : t("hoy.recomendadosGratis")}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {recomendados.map((evento) => (
              <EventoCard key={`recommend-${evento.id}`} evento={evento} onOpen={onOpenEvento} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3">
          <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-teal-700 dark:text-teal-400">{t("hoy.planPersonal")}</p>
          <h3 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{t("hoy.planDelDia")}</h3>
        </div>
        {planDelDia.length === 0 ? (
          <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{t("hoy.planVacio")}</p>
            <button
              onClick={() => onNavigate("eventos")}
              className="shrink-0 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {t("hoy.explorarPlan")}
            </button>
          </div>
        ) : (
          <>
            <ol className="space-y-2">
              {planDelDia.map((evento, index) => (
                <li key={evento.id} className="card flex items-center gap-3 p-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-xs font-extrabold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    {index + 1}
                  </span>
                  <button onClick={() => onOpenEvento(evento)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-xs font-extrabold text-slate-800 dark:text-slate-100">{evento.titulo}</span>
                    <span className="mt-1 block truncate text-[11px] text-slate-400">{evento.hora} · {evento.recinto || evento.lugar}</span>
                  </button>
                  <button
                    onClick={() => onTogglePlan?.(evento)}
                    aria-label={t("hoy.quitarDelPlan")}
                    className="rounded-lg px-2.5 py-2 text-[10px] font-bold text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    {t("hoy.quitar")}
                  </button>
                </li>
              ))}
            </ol>
            {urlRuta && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="route-mode">{t("hoy.modoRuta")}</label>
                <select
                  id="route-mode"
                  value={modoRuta}
                  onChange={(event) => setModoRuta(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="walking">{t("hoy.aPie")}</option>
                  <option value="transit">{t("hoy.transportePublico")}</option>
                </select>
                <a
                  href={urlRuta}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  {t("hoy.abrirRuta")}
                </a>
                {paradasConCoords < planDelDia.length && (
                  <span className="text-[11px] text-slate-400">{t("hoy.paradasSinUbicacion", { count: planDelDia.length - paradasConCoords })}</span>
                )}
              </div>
            )}
            {planDelDia.length >= 2 && !urlRuta && (
              <p className="mt-2 text-[11px] text-slate-400">{t("hoy.rutaNoDisponible")}</p>
            )}
          </>
        )}
      </section>

      <Noticias />
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t("hoy.eventosDia")}</h3>
              {!evLoading && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-orange-700 dark:bg-orange-950 dark:text-orange-300">{eventos.length}</span>}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("hoy.eventosDeDia", { dia: fechaLarga })}</p>
          </div>
          <button onClick={() => onNavigate("eventos")} className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-600 hover:text-orange-700 dark:text-orange-400">
            {t("hoy.verAgenda")} <IconArrow className="h-3.5 w-3.5" />
          </button>
        </div>
        {eventosOffline && (
          <p role="status" className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            {t("common.modoSinConexion")}
          </p>
        )}

        <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-sm">
          <div className="rounded-2xl border border-slate-200/70 bg-white/75 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/75">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{t("hoy.planesEncontrados")}</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{evLoading ? "—" : eventos.length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/70 dark:text-emerald-300/70">{t("hoy.planesGratis")}</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-emerald-800 dark:text-emerald-300">
              {evLoading ? "—" : gratuitos} <IconTicket className="h-4 w-4 opacity-60" />
            </p>
          </div>
        </div>

        {evLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[0, 1, 2, 3].map((n) => <div key={n} className="h-32 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800" />)}
          </div>
        ) : evError ? (
          <div className="card p-7 text-center">
            <p className="text-sm font-semibold text-red-600">{t("common.error")}: {evError}</p>
            <button onClick={recargarEv} className="mt-3 rounded-xl bg-orange-50 px-4 py-2 text-xs font-extrabold text-orange-700 dark:bg-orange-950 dark:text-orange-300">{t("hoy.reintentar")}</button>
          </div>
        ) : eventos.length === 0 ? (
          <div className="card px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <IconSparkles className="h-6 w-6" />
            </div>
            <p className="mt-3 font-bold text-slate-700 dark:text-slate-200">{t("eventos.sinResultados")}</p>
            <p className="mt-1 text-xs text-slate-400">{t("hoy.cambiaFecha")}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {eventos.slice(0, 4).map((e) => <EventoCard key={e.id} evento={e} onOpen={onOpenEvento} />)}
            </div>
            {eventos.length > 4 && (
              <button
                onClick={() => onNavigate("eventos")}
                className="mt-4 w-full rounded-2xl border border-slate-200 bg-white/70 py-3 text-xs font-extrabold text-slate-600 transition hover:border-orange-200 hover:text-orange-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300"
              >
                {t("hoy.verMas", { count: eventos.length - 4 })}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
