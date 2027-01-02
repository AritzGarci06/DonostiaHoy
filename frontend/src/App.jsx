import React, { Suspense, lazy, useCallback, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import "./i18n";

import Hoy from "./components/Hoy.jsx";
import Eventos from "./components/Eventos.jsx";
import Favoritos from "./components/Favoritos.jsx";
import Ajustes from "./components/Ajustes.jsx";
import Noticias from "./components/Noticias.jsx";
const Mapa = lazy(() => import("./components/Mapa.jsx"));
const NoticiasPage = lazy(() => import("./components/NoticiasPage.jsx"));
import EventoDetalle from "./components/EventoDetalle.jsx";
import { eventoEnIdioma } from "./lib/i18nEventos.js";
import { IconSun, IconCalendar, IconPin, IconStar, IconSettings, IconSparkles } from "./components/icons.jsx";
import { getFavoritos } from "./lib/favoritos.js";
import { getPlan, togglePlan } from "./lib/plan.js";
import { guardarPreferencias, leerPreferencias } from "./lib/preferencias.js";
import {
  guardarFavoritosCuenta,
  guardarPreferenciasCuenta,
  solicitarEnlaceAcceso,
  supabase,
  supabaseConfigured,
  sincronizarCuenta,
} from "./lib/supabase.js";
import { API_BASE_URL, hoyISO } from "./lib/useApi.js";
import { sincronizarReportesPendientes } from "./lib/reportes.js";
import { aplicarSeoEvento, restaurarSeo } from "./lib/seo.js";
import { sincronizarFavoritosPush } from "./lib/push.js";
import { iniciarComprobacionActualizaciones } from "./lib/version.js";

const TABS = [
  { key: "hoy", icon: IconSun, label: "nav.hoy" },
  { key: "noticias", icon: IconSparkles, label: "nav.noticias" },
  { key: "eventos", icon: IconCalendar, label: "nav.eventos" },
  { key: "mapa", icon: IconPin, label: "nav.mapa" },
  { key: "favoritos", icon: IconStar, label: "nav.favoritos" },
  { key: "ajustes", icon: IconSettings, label: "nav.ajustes" },
];

const LANGS = ["es", "eu", "en"];

export default function App() {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState("hoy");
  const [fechaSeleccionada, setFecha] = useState(null);
  const [eventoDetalle, setEventoDetalle] = useState(null);
  const [eventoUrlId] = useState(() => new URLSearchParams(window.location.search).get("evento"));
  const [swUpdateWorker, setSwUpdateWorker] = useState(null);
  const [favoritosCount, setFavoritosCount] = useState(() => getFavoritos().length);
  const [preferences, setPreferences] = useState(() => leerPreferencias());
  const [dark, setDarkState] = useState(() => leerPreferencias().tema === "dark");
  const [user, setUser] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const diaPlan = fechaSeleccionada || hoyISO();
  const [planIds, setPlanIds] = useState(() => getPlan(diaPlan));
  const [sinConexion, setSinConexion] = useState(() => typeof navigator !== "undefined" && navigator.onLine === false);
  const [promptInstalacion, setPromptInstalacion] = useState(null);

  const actualizarUrlEvento = useCallback((id) => {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("evento", String(id));
    else url.searchParams.delete("evento");
    window.history.replaceState({}, "", url);
  }, []);

  const abrirEvento = useCallback((evento) => {
    setEventoDetalle(evento || null);
    actualizarUrlEvento(evento?.id || null);
  }, [actualizarUrlEvento]);

  const cerrarEvento = useCallback(() => {
    setEventoDetalle(null);
    actualizarUrlEvento(null);
  }, [actualizarUrlEvento]);

  useEffect(() => {
    if (!eventoUrlId) return undefined;
    let activo = true;
    const buscar = (eventos) => (eventos || []).find((e) => String(e.id) === String(eventoUrlId)) || null;
    try {
      const cache = JSON.parse(localStorage.getItem("donostiahoy:api-cache:/events") || "null");
      const encontrado = buscar(cache?.data?.eventos);
      if (activo && encontrado) setEventoDetalle(encontrado);
    } catch {}
    fetch(`${API_BASE_URL}/events`, { signal: AbortSignal.timeout(12000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const encontrado = buscar(json?.eventos);
        if (activo && encontrado) setEventoDetalle(encontrado);
      })
      .catch(() => {});
    return () => { activo = false; };
  }, [eventoUrlId]);

  const actualizarPreferencias = (cambios) => {
    const next = { ...preferences, ...cambios };
    setPreferences(next);
    guardarPreferencias(next);
    if (cambios.tema) setDarkState(cambios.tema === "dark");
    if (cambios.idioma && cambios.idioma !== i18n.language) i18n.changeLanguage(cambios.idioma);
    if (user) {
      guardarPreferenciasCuenta(user.id, next).catch((error) => setSyncError(error.message));
    }
  };

  const setDark = (value) => {
    const next = typeof value === "function" ? value(dark) : value;
    actualizarPreferencias({ tema: next ? "dark" : "light" });
  };

  const cambiarIdioma = (idioma) => actualizarPreferencias({ idioma });

  const manejarPlan = (evento) => {
    const fechaPlan = fechaSeleccionada || evento.fecha || evento.fechas?.[0] || hoyISO();
    const ids = togglePlan(evento, fechaPlan);
    if (fechaPlan === diaPlan) setPlanIds(ids);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("donostiahoy:tema", dark ? "dark" : "light");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0B1720" : "#F2F3EE");
  }, [dark]);

  useEffect(() => {
    if (preferences.idioma && preferences.idioma !== i18n.language) {
      i18n.changeLanguage(preferences.idioma);
    }
  }, []);

  useEffect(() => {
    setPlanIds(getPlan(diaPlan));
  }, [diaPlan]);

  useEffect(() => {
    const actualizar = (event) => {
      if (!event.detail?.fecha || event.detail.fecha === diaPlan) setPlanIds(getPlan(diaPlan));
    };
    window.addEventListener("donostiahoy:plan", actualizar);
    return () => window.removeEventListener("donostiahoy:plan", actualizar);
  }, [diaPlan]);

  useEffect(() => {
    const actualizar = () => {
      const ids = getFavoritos();
      setFavoritosCount(ids.length);
      sincronizarFavoritosPush(ids, i18n.language);
      if (navigator.setAppBadge) navigator.setAppBadge(ids.length).catch(() => {});
    };
    window.addEventListener("donostiahoy:favoritos", actualizar);
    if (navigator.setAppBadge && getFavoritos().length > 0) navigator.setAppBadge(getFavoritos().length).catch(() => {});
    return () => window.removeEventListener("donostiahoy:favoritos", actualizar);
  }, [i18n.language]);

  useEffect(() => {
    if (window.Capacitor?.isNativePlatform?.()) return undefined;
    const alPrompt = (evento) => {
      evento.preventDefault();
      setPromptInstalacion(evento);
    };
    const alInstalar = () => setPromptInstalacion(null);
    window.addEventListener("beforeinstallprompt", alPrompt);
    window.addEventListener("appinstalled", alInstalar);
    return () => {
      window.removeEventListener("beforeinstallprompt", alPrompt);
      window.removeEventListener("appinstalled", alInstalar);
    };
  }, []);

  useEffect(() => {
    const handler = (event) => setSwUpdateWorker(event.detail?.worker || null);
    window.addEventListener("donostiahoy:sw-update", handler);
    return () => window.removeEventListener("donostiahoy:sw-update", handler);
  }, []);

  useEffect(() => iniciarComprobacionActualizaciones(), []);

  useEffect(() => {
    const alConectar = () => {
      setSinConexion(false);
      sincronizarReportesPendientes().catch(() => {});
    };
    const alDesconectar = () => setSinConexion(true);
    window.addEventListener("online", alConectar);
    window.addEventListener("offline", alDesconectar);
    if (navigator.onLine) sincronizarReportesPendientes().catch(() => {});
    return () => {
      window.removeEventListener("online", alConectar);
      window.removeEventListener("offline", alDesconectar);
    };
  }, []);

  const aplicarActualizacion = () => {
    if (!swUpdateWorker) return;
    swUpdateWorker.postMessage({ type: "SKIP_WAITING" });
  };

  useEffect(() => {
    if (!supabaseConfigured || !supabase) return undefined;
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setSyncError(error.message);
      setUser(data.session?.user || null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      setSyncError("");
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user || !supabaseConfigured) return undefined;
    let active = true;
    setSyncing(true);
    sincronizarCuenta(user.id)
      .then((result) => {
        if (!active || !result) return;
        const next = result.preferences;
        setPreferences(next);
        guardarPreferencias(next);
        setDarkState(next.tema === "dark");
        if (next.idioma) i18n.changeLanguage(next.idioma);
        setSyncError("");
      })
      .catch((error) => { if (active) setSyncError(error.message); })
      .finally(() => { if (active) setSyncing(false); });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (eventoDetalle) aplicarSeoEvento(eventoEnIdioma(eventoDetalle, i18n.language));
    else restaurarSeo();
    return () => restaurarSeo();
  }, [eventoDetalle, i18n.language]);

  useEffect(() => {
    if (!user || syncing) return undefined;
    let active = true;
    const sincronizarFavoritos = () => {
      guardarFavoritosCuenta(user.id, getFavoritos())
        .catch((error) => { if (active) setSyncError(error.message); });
    };
    window.addEventListener("donostiahoy:favoritos", sincronizarFavoritos);
    return () => {
      active = false;
      window.removeEventListener("donostiahoy:favoritos", sincronizarFavoritos);
    };
  }, [user?.id, syncing]);

  const iniciarSesion = async (email) => {
    await solicitarEnlaceAcceso(email);
  };

  const cerrarSesion = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
  };

  const hoyTexto = new Intl.DateTimeFormat(i18n.language, {
    weekday: "long", day: "numeric", month: "long",
  }).format(new Date()).replace(/^./, (c) => c.toUpperCase());

  const fecha = fechaSeleccionada;
  const props = {
    fecha,
    setFecha,
    onOpenEvento: abrirEvento,
    onNavigate: setTab,
    preferences,
    planIds,
    onTogglePlan: manejarPlan,
    dark,
  };

  const renderTab = () => {
    switch (tab) {
      case "hoy": return <Hoy {...props} />;
      case "noticias": return <NoticiasPage onOpenEvento={abrirEvento} />;
      case "eventos": return <Eventos {...props} />;
      case "mapa": return <Mapa {...props} />;
      case "favoritos": return <Favoritos {...props} />;
      case "ajustes": return (
        <Ajustes
          dark={dark}
          setDark={setDark}
          preferences={preferences}
          onChangePreferences={actualizarPreferencias}
          user={user}
          authConfigured={supabaseConfigured}
          onSignIn={iniciarSesion}
          onSignOut={cerrarSesion}
          syncing={syncing}
          syncError={syncError}
          onClearSyncError={() => setSyncError("")}
        />
      );
      default: return <Hoy {...props} />;
    }
  };

  return (
    <>
    <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-ria focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-paper">{t("app.saltarContenido")}</a>
      {sinConexion && (
        <div role="status" className="fixed inset-x-0 top-0 z-40 bg-signal px-4 py-2 text-center text-xs font-bold text-ink">
          {t("common.modoSinConexion")}
        </div>
      )}
    <div className="min-h-screen flex bg-paper text-ink relative overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[264px] shrink-0 flex-col bg-surface border-r border-ink/10 sticky top-0 h-screen z-20 px-7 py-8">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-11 h-11 rounded-xl bg-ria text-paper flex items-center justify-center">
            <IconSun className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-[22px] font-extrabold leading-none">{t("app.name")}</h1>
            <p className="mt-1 text-xs text-ink/55">Donostia / San Sebastián</p>
          </div>
        </div>

        <p className="px-4 mb-2 text-xs font-semibold text-ink/45">{t("nav.explorar")}</p>
        <nav className="flex-1" aria-label={t("nav.explorar")}>
          {TABS.map(({ key, icon: Icon, label }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                onMouseEnter={key === "mapa" ? () => import("./components/Mapa.jsx") : key === "noticias" ? () => import("./components/NoticiasPage.jsx") : undefined}
                aria-current={active ? "page" : undefined}
                className={`relative w-full flex items-center gap-3.5 px-4 py-3.5 text-[15px] border-b border-ink/10 text-left ${
                  active ? "font-bold text-ria" : "font-medium text-ink/65 hover:text-ink"
                }`}
              >
                {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-ria" aria-hidden="true" />}
                <Icon className="w-[19px] h-[19px] shrink-0" />
                {t(label)}
                {key === "favoritos" && favoritosCount > 0 && (
                  <span className={`ml-auto min-w-6 h-6 px-1.5 inline-flex items-center justify-center rounded-md text-[11px] font-bold ${
                    active ? "bg-ria text-paper" : "bg-seafoam text-ink"
                  }`}>{favoritosCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 rounded-xl bg-seafoam/40 border border-ink/10 mb-5">
          <p className="font-display text-base font-bold leading-snug">{t("app.tagline")}</p>
          <p className="text-xs leading-relaxed text-ink/65 mt-1.5">{t("nav.sidebarHint")}</p>
        </div>
        <div className="pt-4 border-t border-ink/10">
          <p className="text-xs font-semibold text-ink/50 mb-2">{t("ajustes.idioma")}</p>
          <div className="flex gap-1">
            {LANGS.map((lng) => (
              <button
                key={lng}
                onClick={() => cambiarIdioma(lng)}
                aria-pressed={i18n.language === lng}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                  i18n.language === lng ? "bg-ria text-paper" : "text-ink/55 hover:bg-seafoam/40"
                }`}
              >
                {lng}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-20 mobile-header">
          <div className="px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-ria text-paper flex items-center justify-center">
                <IconSun className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-extrabold leading-none">{t("app.name")}</h1>
                <p className="mt-1 text-xs text-ink/55">{hoyTexto}</p>
              </div>
            </div>
            <button
              onClick={() => setDark(!dark)}
              aria-label={dark ? t("ajustes.temaClaro") : t("ajustes.temaOscuro")}
              className="w-10 h-10 rounded-xl border border-ink/10 bg-surface text-ink text-lg"
            >{dark ? "☀" : "☾"}</button>
          </div>
        </header>

        <header className="hidden lg:flex items-end justify-between px-10 xl:px-14 pt-8 pb-4 border-b border-ink/10">
          <div>
            <p className="font-display text-2xl font-bold leading-tight">{t("app.tagline")}</p>
            <p className="text-sm text-ink/55 mt-1">{hoyTexto}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center border border-ink/10 rounded-xl p-1 bg-surface">
              {LANGS.map((lng) => (
                <button
                  key={lng}
                  onClick={() => cambiarIdioma(lng)}
                  aria-pressed={i18n.language === lng}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    i18n.language === lng ? "bg-ria text-paper" : "text-ink/55 hover:text-ink"
                  }`}
                >{lng}</button>
              ))}
            </div>
            <button
              onClick={() => setDark(!dark)}
              aria-label={dark ? t("ajustes.temaClaro") : t("ajustes.temaOscuro")}
              className="w-10 h-10 rounded-xl border border-ink/10 bg-surface text-ink text-lg"
            >{dark ? "☀" : "☾"}</button>
          </div>
        </header>

        <main id="contenido" className="relative z-10 flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-14 pb-28 lg:pb-12 pt-6 lg:pt-8">
          <div key={tab} className="page-enter w-full max-w-[1280px] mx-auto">
            <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-seafoam/40" role="status" aria-label={t("common.cargando")} />}>
              {renderTab()}
            </Suspense>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 mobile-nav" aria-label={t("nav.explorar")}>
        <div className="max-w-xl mx-auto flex justify-around px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
          {TABS.map(({ key, icon: Icon, label }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                onMouseEnter={key === "mapa" ? () => import("./components/Mapa.jsx") : key === "noticias" ? () => import("./components/NoticiasPage.jsx") : undefined}
                aria-current={active ? "page" : undefined}
                className={`relative min-w-[58px] flex flex-col items-center gap-1 px-2.5 py-1 ${
                  active ? "text-ria font-bold" : "text-ink/50"
                }`}
              >
                {active && <span className="absolute top-0 h-[2px] w-8 bg-ria" aria-hidden="true" />}
                <div className={`relative p-1.5 rounded-lg ${active ? "bg-seafoam/60" : ""}`}>
                  <Icon className="w-[19px] h-[19px]" />
                  {key === "favoritos" && favoritosCount > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-ria ring-2 ring-paper" />}
                </div>
                <span className="text-[10px] font-semibold">{t(label)}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {eventoDetalle && (
        <EventoDetalle
          evento={eventoEnIdioma(eventoDetalle, i18n.language)}
          onClose={cerrarEvento}
          onTogglePlan={manejarPlan}
          isPlanned={getPlan(fechaSeleccionada || eventoDetalle.fecha || eventoDetalle.fechas?.[0] || hoyISO()).includes(eventoDetalle.id)}
        />
      )}
      {promptInstalacion && !swUpdateWorker && (
        <div role="status" className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-ink/20 bg-surface px-4 py-3 text-xs text-ink lg:bottom-6">
          <span>{t("app.instalarAyuda")}</span>
          <button
            onClick={async () => {
              await promptInstalacion.prompt();
              setPromptInstalacion(null);
            }}
            className="shrink-0 rounded-lg bg-ria px-3 py-1.5 font-bold text-paper"
          >
            {t("app.instalar")}
          </button>
        </div>
      )}
      {swUpdateWorker && (
        <div role="status" className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-ink/20 bg-ink text-paper px-5 py-3 text-sm font-semibold lg:bottom-6">
          <span>{t("app.actualizacionDisponible")}</span>
          <button
            onClick={aplicarActualizacion}
            className="ml-3 rounded-lg bg-signal text-ink px-3 py-1.5 text-xs font-bold"
          >
            {t("app.actualizarAhora")}
          </button>
        </div>
      )}
    </div>
    </>
  );
}
