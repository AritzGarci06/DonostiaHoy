import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconWind, IconPin, IconSparkles, IconTicket, IconCalendar } from "./icons.jsx";
import EventoCard from "./EventoCard.jsx";
import Noticias from "./Noticias.jsx";
import { useFetch, hoyISO, sumarDias } from "../lib/useApi.js";
import { rutaGoogleMaps } from "../lib/geo.js";
import { eventoEnIdioma } from "../lib/i18nEventos.js";
import { estaEnCurso } from "../lib/enCurso.js";

export default function Hoy({
  fecha, setFecha, onOpenEvento, onNavigate, preferences, planIds = [], onTogglePlan,
}) {
  const { t, i18n } = useTranslation();
  const [modoRuta, setModoRuta] = useState("walking");
  const hoy = hoyISO();
  const f = fecha || hoy;
  const { data: evData, error: evError, loading: evLoading, recargar: recargarEv, offline: eventosOffline } = useFetch(`/events?fecha=${f}`);
  const { data: clima, error: wError, loading: wLoading, recargar: recargarW } = useFetch("/weather");
  const [climaDirecto, setClimaDirecto] = useState(() => {
    try { return JSON.parse(localStorage.getItem("donostiahoy:weather-directo") || "null"); } catch { return null; }
  });
  const [climaUbicacion, setClimaUbicacion] = useState(null);
  const [climaGeoCargando, setClimaGeoCargando] = useState(false);
  const [climaGeoError, setClimaGeoError] = useState("");

  useEffect(() => {
    if (!wError) return undefined;
    let activo = true;
    (async () => {
      try {
        const url = "https://api.open-meteo.com/v1/forecast?latitude=43.3183&longitude=-2.008&hourly=temperature_2m,precipitation,wind_speed_10m,weather_code&daily=sunrise,sunset&timezone=Europe/Madrid&forecast_days=3";
        const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!r.ok) return;
        const weather = await r.json();
        let marine = null;
        try {
          const mr = await fetch("https://marine-api.open-meteo.com/v1/marine?latitude=43.3183&longitude=-2.008&hourly=wave_height,wave_period,wave_direction&timezone=Europe/Madrid&forecast_days=2", { signal: AbortSignal.timeout(8000) });
          if (mr.ok) marine = await mr.json();
        } catch {}
        if (!activo) return;
        const resultado = { weather, marine };
        setClimaDirecto(resultado);
        try { localStorage.setItem("donostiahoy:weather-directo", JSON.stringify(resultado)); } catch {}
      } catch {}
    })();
    return () => { activo = false; };
  }, [wError]);

  const usarClimaUbicacion = () => {
    setClimaGeoError("");
    if (!navigator.geolocation) { setClimaGeoError(t("eventos.geolocalizacionNoDisponible")); return; }
    setClimaGeoCargando(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&hourly=temperature_2m,wind_speed_10m&timezone=auto&forecast_days=1`;
          const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
          if (!r.ok) throw new Error();
          const weather = await r.json();
          setClimaUbicacion({ lat: coords.latitude, lon: coords.longitude, weather });
        } catch {
          setClimaGeoError(t("hoy.reintentarTiempo"));
        } finally {
          setClimaGeoCargando(false);
        }
      },
      () => { setClimaGeoCargando(false); setClimaGeoError(t("eventos.geolocalizacionError")); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const climaEfectivo = climaUbicacion || clima || climaDirecto;
  const now = new Date().getHours();
  const fmt = (valor) => typeof valor === "number"
    ? new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(valor)
    : valor;
  const temp = fmt(climaEfectivo?.weather?.hourly?.temperature_2m?.[now] ?? "—");
  const wind = fmt(climaEfectivo?.weather?.hourly?.wind_speed_10m?.[now] ?? "—");
  const ola = fmt(climaEfectivo?.marine?.hourly?.wave_height?.[now] ?? "—");
  const eventos = (evData?.eventos || []).map((e) => eventoEnIdioma(e, i18n.language));
  const gratuitos = eventos.filter((e) => e.gratis).length;
  const intereses = preferences?.categorias || [];
  const recomendados = (intereses.length
    ? eventos.filter((evento) => intereses.includes(evento.tipoBase || evento.tipo))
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
  }).format(new Date(`${f}T12:00:00`)).replace(/^./, (c) => c.toUpperCase());

  return (
    <div className="space-y-7 lg:space-y-9">
      <section className="relative overflow-hidden rounded-2xl bg-ria text-paper">
        <svg viewBox="0 0 600 160" aria-hidden="true" className="pointer-events-none absolute -right-8 bottom-16 hidden h-40 w-[420px] text-paper/15 sm:block">
          <path d="M0 96 C90 52 160 128 250 92 S420 40 600 86" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M0 120 C100 78 170 150 270 114 S440 66 600 108" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M0 144 C110 104 185 172 290 136 S460 92 600 130" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
        <div className="relative px-6 pt-7 sm:px-9 sm:pt-9">
          <p className="inline-flex items-center gap-2 border-b border-paper/30 pb-2 text-sm font-semibold text-paper/80">{fechaLarga}</p>
          <h2 className="mt-3 max-w-3xl font-display text-[2.75rem] font-extrabold leading-[1.02] sm:text-6xl">
            {t("hoy.title")}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/80 sm:text-base">
            {t("hoy.heroTexto")}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate("eventos")}
              className="rounded-xl bg-paper px-4 py-3 text-xs font-bold text-ria transition hover:opacity-90"
            >
              {t("hoy.verTodos")}
            </button>
            <button
              onClick={() => onNavigate("mapa")}
              className="inline-flex items-center gap-2 rounded-xl border border-paper/30 px-4 py-3 text-xs font-bold text-paper transition hover:bg-paper/10"
            >
              <IconPin className="h-4 w-4" aria-hidden="true" /> {t("nav.mapa")}
            </button>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-3 border-t border-paper/20">
          <div className="px-5 py-5 sm:px-9">
            <p className="text-xs font-semibold text-paper/70">{t("hoy.tiempo")}</p>
            <p className="mt-1 font-display text-3xl font-bold leading-none sm:text-4xl">
              {wLoading && !climaEfectivo ? "—" : temp}°
            </p>
          </div>
          <div className="border-l border-paper/20 px-4 py-5 sm:px-7">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-paper/70">
              <IconWind className="h-3.5 w-3.5" aria-hidden="true" /> {t("tiempo.viento")}
            </p>
            <p className="mt-1 font-display text-xl font-bold leading-none sm:text-2xl">
              {wLoading && !climaEfectivo ? "—" : wind} <small className="text-xs font-semibold text-paper/70">km/h</small>
            </p>
          </div>
          <div className="border-l border-paper/20 px-4 py-5 sm:px-7">
            <p className="text-xs font-semibold text-paper/70">{t("tiempo.oleaje")}</p>
            <p className="mt-1 font-display text-xl font-bold leading-none sm:text-2xl">
              {wLoading && !climaEfectivo ? "—" : ola} <small className="text-xs font-semibold text-paper/70">m</small>
            </p>
          </div>
        </div>
        {(wError && !climaEfectivo) || climaUbicacion || climaGeoError ? (
          <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-paper/20 px-5 py-2.5 text-xs sm:px-9">
            {climaUbicacion && <span className="font-semibold text-paper/85">{t("hoy.tiempoUbicacion")}</span>}
            <button onClick={climaUbicacion ? () => { setClimaUbicacion(null); setClimaGeoError(""); } : usarClimaUbicacion} disabled={climaGeoCargando} className="font-semibold underline underline-offset-2 disabled:opacity-60">
              {climaGeoCargando ? t("eventos.actualizando") : climaUbicacion ? t("hoy.tiempoDonostia") : t("hoy.tiempoMiUbicacion")}
            </button>
            {wError && !climaEfectivo && (
              <button onClick={recargarW} className="font-semibold underline underline-offset-2">
                {t("hoy.reintentarTiempo")}
              </button>
            )}
            {climaGeoError && <span className="text-paper/80">{climaGeoError}</span>}
          </div>
        ) : (
          <div className="flex justify-end border-t border-paper/20 px-5 py-2 sm:px-9">
            <button onClick={usarClimaUbicacion} className="text-xs font-semibold text-paper/80 underline underline-offset-2 hover:text-paper">
              {t("hoy.tiempoMiUbicacion")}
            </button>
          </div>
        )}
      </section>

      <section aria-label={t("hoy.seleccionaFecha")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ria">{t("hoy.planesCerca")}</p>
            <h3 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">{t("hoy.eligeDia")}</h3>
          </div>
          <div className="flex items-center gap-1 self-start rounded-2xl border border-ink/10 bg-surface p-1.5 sm:self-auto">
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
                    activa ? "bg-ria text-paper" : "text-ink/60 hover:bg-seafoam/50"
                  }`}
                >
                  <span className="block text-xs font-bold">{opcion.label}</span>
                  <span className={`mt-0.5 block text-[10px] font-semibold capitalize ${activa ? "text-paper/75" : "text-ink/45"}`}>{dia}</span>
                </button>
              );
            })}
            <label className="relative ml-1 flex h-[52px] w-[54px] cursor-pointer items-center justify-center rounded-xl bg-seafoam/50 text-ink transition hover:bg-seafoam">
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
          <div className="mb-4 border-b border-ink/10 pb-3">
            <p className="text-sm font-semibold text-ria">{t("hoy.personalizado")}</p>
            <h3 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">{t("hoy.recomendados")}</h3>
            <p className="mt-1 text-sm text-ink/65">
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
        <div className="mb-4 border-b border-ink/10 pb-3">
          <p className="text-sm font-semibold text-ria">{t("hoy.planPersonal")}</p>
          <h3 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">{t("hoy.planDelDia")}</h3>
        </div>
        {planDelDia.length === 0 ? (
          <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-ink/65">{t("hoy.planVacio")}</p>
            <button
              onClick={() => onNavigate("eventos")}
              className="shrink-0 rounded-xl bg-ria px-4 py-2.5 text-xs font-bold text-paper transition hover:opacity-90"
            >
              {t("hoy.explorarPlan")}
            </button>
          </div>
        ) : (
          <>
            <ol className="divide-y divide-ink/10 border-y border-ink/10">
              {planDelDia.map((evento, index) => (
                <li key={evento.id} className="flex items-center gap-3 py-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-seafoam font-display text-sm font-bold text-ria">
                    {index + 1}
                  </span>
                  <button onClick={() => onOpenEvento(evento)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-bold text-ink">
                      {evento.titulo}
                      {estaEnCurso(evento) && (
                        <span className="ml-2 inline-block rounded-full bg-signal px-1.5 py-0.5 align-middle text-[10px] font-bold text-ink">
                          {t("eventos.enCurso")}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-ink/55">{evento.hora} · {evento.recinto || evento.lugar}</span>
                  </button>
                  <button
                    onClick={() => onTogglePlan?.(evento)}
                    aria-label={t("hoy.quitarDelPlan")}
                    className="rounded-lg px-2.5 py-2 text-xs font-semibold text-ink/50 transition hover:text-signal"
                  >
                    {t("hoy.quitar")}
                  </button>
                </li>
              ))}
            </ol>
            {urlRuta && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="route-mode">{t("hoy.modoRuta")}</label>
                <select
                  id="route-mode"
                  value={modoRuta}
                  onChange={(event) => setModoRuta(event.target.value)}
                  className="rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-xs font-semibold text-ink"
                >
                  <option value="walking">{t("hoy.aPie")}</option>
                  <option value="transit">{t("hoy.transportePublico")}</option>
                </select>
                <a
                  href={urlRuta}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-ria px-4 py-2.5 text-xs font-bold text-paper transition hover:opacity-90"
                >
                  {t("hoy.abrirRuta")}
                </a>
                {paradasConCoords < planDelDia.length && (
                  <span className="text-xs text-ink/55">{t("hoy.paradasSinUbicacion", { count: planDelDia.length - paradasConCoords })}</span>
                )}
              </div>
            )}
            {planDelDia.length >= 2 && !urlRuta && (
              <p className="mt-2 text-xs text-ink/55">{t("hoy.rutaNoDisponible")}</p>
            )}
          </>
        )}
      </section>

      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4 border-b border-ink/10 pb-3">
          <div>
            <p className="text-sm font-semibold text-ria">{t("hoy.noticiasTitulo")}</p>
            <h3 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">{t("noticias.title")}</h3>
          </div>
          <button
            onClick={() => onNavigate("noticias")}
            className="shrink-0 text-sm font-bold text-ria underline-offset-4 hover:underline"
          >
            {t("hoy.verNoticias")}
          </button>
        </div>
        <Noticias />
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3 border-b border-ink/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-2xl font-bold text-ink sm:text-3xl">{t("hoy.eventosDia")}</h3>
              {!evLoading && <span className="rounded-full bg-signal/15 px-2 py-0.5 text-xs font-bold text-signal">{eventos.length}</span>}
            </div>
            <p className="mt-1 text-sm text-ink/65">{t("hoy.eventosDeDia", { dia: fechaLarga })}</p>
          </div>
          <button onClick={() => onNavigate("eventos")} className="shrink-0 text-sm font-bold text-ria underline-offset-4 hover:underline">
            {t("hoy.verAgenda")}
          </button>
        </div>
        {eventosOffline && (
          <p role="status" className="mb-3 rounded-xl bg-seafoam/60 px-3 py-2 text-xs text-ink">
            {t("common.modoSinConexion")}
          </p>
        )}

        <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-sm">
          <div className="rounded-xl border border-ink/10 bg-surface px-4 py-3">
            <p className="text-xs font-semibold text-ink/60">{t("hoy.planesEncontrados")}</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">{evLoading ? "—" : eventos.length}</p>
          </div>
          <div className="rounded-xl border border-ink/10 bg-seafoam/40 px-4 py-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink/60">
              {t("hoy.planesGratis")} <IconTicket className="h-3.5 w-3.5 text-signal" />
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {evLoading ? "—" : gratuitos}
            </p>
          </div>
        </div>

        {evLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[0, 1, 2, 3].map((n) => <div key={n} className="h-32 animate-pulse rounded-xl bg-seafoam/50" />)}
          </div>
        ) : evError ? (
          <div className="card p-7 text-center">
            <p className="text-sm font-semibold text-signal">{t("common.error")}: {evError}</p>
            <button onClick={recargarEv} className="mt-3 rounded-xl bg-seafoam/60 px-4 py-2 text-xs font-bold text-ria">{t("hoy.reintentar")}</button>
          </div>
        ) : eventos.length === 0 ? (
          <div className="card px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-seafoam text-ria">
              <IconSparkles className="h-6 w-6" />
            </div>
            <p className="mt-3 font-display text-lg font-bold text-ink">{t("eventos.sinResultados")}</p>
            <p className="mt-1 text-sm text-ink/60">{t("hoy.cambiaFecha")}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {eventos.slice(0, 4).map((e) => <EventoCard key={e.id} evento={e} onOpen={onOpenEvento} />)}
            </div>
            {eventos.length > 4 && (
              <button
                onClick={() => onNavigate("eventos")}
                className="mt-4 w-full rounded-xl border border-ink/10 bg-surface py-3 text-xs font-bold text-ink/70 transition hover:border-ria hover:text-ria"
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
