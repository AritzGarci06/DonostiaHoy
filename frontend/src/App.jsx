import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import "./i18n";

import Hoy from "./components/Hoy.jsx";
import Eventos from "./components/Eventos.jsx";
import Mapa from "./components/Mapa.jsx";
import Favoritos from "./components/Favoritos.jsx";
import Ajustes from "./components/Ajustes.jsx";
import Noticias from "./components/Noticias.jsx";
import NoticiasPage from "./components/NoticiasPage.jsx";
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
import { hoyISO } from "./lib/useApi.js";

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
  const [swUpdateWorker, setSwUpdateWorker] = useState(null);
  const [favoritosCount, setFavoritosCount] = useState(() => getFavoritos().length);
  const [preferences, setPreferences] = useState(() => leerPreferencias());
  const [dark, setDarkState] = useState(() => leerPreferencias().tema === "dark");
  const [user, setUser] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const diaPlan = fechaSeleccionada || hoyISO();
  const [planIds, setPlanIds] = useState(() => getPlan(diaPlan));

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
    const actualizar = () => setFavoritosCount(getFavoritos().length);
    window.addEventListener("donostiahoy:favoritos", actualizar);
    return () => window.removeEventListener("donostiahoy:favoritos", actualizar);
  }, []);

  useEffect(() => {
    const handler = (event) => setSwUpdateWorker(event.detail?.worker || null);
    window.addEventListener("donostiahoy:sw-update", handler);
    return () => window.removeEventListener("donostiahoy:sw-update", handler);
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
  }).format(new Date());

  const fecha = fechaSeleccionada;
  const props = {
    fecha,
    setFecha,
    onOpenEvento: setEventoDetalle,
    onNavigate: setTab,
    preferences,
    planIds,
    onTogglePlan: manejarPlan,
    dark,
  };

  const renderTab = () => {
    switch (tab) {
      case "hoy": return <Hoy {...props} />;
      case "noticias": return <NoticiasPage onOpenEvento={setEventoDetalle} />;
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
    <div className="min-h-screen flex bg-[#f5f6f3] dark:bg-slate-950 relative overflow-x-hidden transition-colors">
      <div className="pointer-events-none fixed -top-40 -right-28 w-[34rem] h-[34rem] rounded-full bg-orange-200/25 dark:bg-orange-900/10 blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 w-[30rem] h-[30rem] rounded-full bg-teal-200/20 dark:bg-teal-900/10 blur-3xl" />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[272px] shrink-0 flex-col bg-white/75 dark:bg-slate-900/75 backdrop-blur-2xl border-r border-slate-200/70 dark:border-slate-800 sticky top-0 h-screen z-20 px-6 py-7">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-12 h-12 rounded-[18px] bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 ring-4 ring-orange-50 dark:ring-orange-950/50">
            <IconSun className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">{t("app.name")}</h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Donostia / San Sebastián</p>
          </div>
        </div>

        <p className="px-3 mb-3 text-[10px] font-extrabold uppercase tracking-[.18em] text-slate-400">{t("nav.explorar")}</p>
        <nav className="space-y-1.5 flex-1" aria-label={t("nav.explorar")}>
          {TABS.map(({ key, icon: Icon, label }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                  active
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg shadow-slate-900/10"
                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
                {t(label)}
                {key === "favoritos" && favoritosCount > 0 && (
                  <span className={`ml-auto min-w-6 h-6 px-1.5 inline-flex items-center justify-center rounded-full text-[10px] font-extrabold ${
                    active ? "bg-white/15 text-white dark:bg-slate-900/10 dark:text-slate-900" : "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                  }`}>{favoritosCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/50 dark:to-slate-800 border border-orange-100/70 dark:border-orange-900/40 mb-5">
          <p className="text-xs font-extrabold text-slate-800 dark:text-white">{t("app.tagline")}</p>
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 mt-1">{t("nav.sidebarHint")}</p>
        </div>
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">{t("ajustes.idioma")}</p>
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            {LANGS.map((lng) => (
              <button
                key={lng}
                 onClick={() => cambiarIdioma(lng)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold uppercase ${
                  i18n.language === lng ? "bg-white dark:bg-slate-700 text-orange-600 shadow-sm" : "text-slate-400"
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
              <div className="w-10 h-10 rounded-[15px] bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25">
                <IconSun className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">{t("app.name")}</h1>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{hoyTexto}</p>
              </div>
            </div>
            <button
              onClick={() => setDark(!dark)}
              aria-label={dark ? t("ajustes.temaClaro") : t("ajustes.temaOscuro")}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-amber-300 text-lg"
            >{dark ? "☀" : "☾"}</button>
          </div>
        </header>

        <header className="hidden lg:flex items-center justify-between px-10 xl:px-14 pt-7 pb-1">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.16em] text-orange-600 dark:text-orange-400">{t("app.tagline")}</p>
            <p className="text-sm font-semibold text-slate-400 dark:text-slate-500 capitalize mt-1">{hoyTexto}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 rounded-xl p-1">
              {LANGS.map((lng) => (
                <button
                  key={lng}
                   onClick={() => cambiarIdioma(lng)}
                  aria-pressed={i18n.language === lng}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition ${
                    i18n.language === lng ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >{lng}</button>
              ))}
            </div>
            <button
              onClick={() => setDark(!dark)}
              aria-label={dark ? t("ajustes.temaClaro") : t("ajustes.temaOscuro")}
              className="w-10 h-10 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-slate-600 dark:text-amber-300 text-lg hover:-translate-y-0.5 transition"
            >{dark ? "☀" : "☾"}</button>
          </div>
        </header>

        <main className="relative z-10 flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-14 pb-28 lg:pb-12 pt-5 lg:pt-7">
          <div className="w-full max-w-[1500px] mx-auto">{renderTab()}</div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 mobile-nav" aria-label={t("nav.explorar")}>
        <div className="max-w-xl mx-auto flex justify-around px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
          {TABS.map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-current={tab === key ? "page" : undefined}
              className={`relative min-w-[58px] flex flex-col items-center gap-1 px-2.5 py-1 rounded-xl transition-colors ${
                tab === key ? "text-orange-600 dark:text-orange-400" : "text-slate-400 dark:text-slate-500"
              }`}
            >
              <div className={`relative p-1.5 rounded-xl transition-all ${tab === key ? "bg-orange-100 dark:bg-orange-950/80" : ""}`}>
                <Icon className="w-[19px] h-[19px]" />
                {key === "favoritos" && favoritosCount > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-orange-500 ring-2 ring-white dark:ring-slate-900" />}
              </div>
              <span className="text-[9px] font-extrabold">{t(label)}</span>
            </button>
          ))}
        </div>
      </nav>

      {eventoDetalle && (
        <EventoDetalle
          evento={eventoDetalle}
          onClose={() => setEventoDetalle(null)}
          onTogglePlan={manejarPlan}
          isPlanned={getPlan(fechaSeleccionada || eventoDetalle.fecha || eventoDetalle.fechas?.[0] || hoyISO()).includes(eventoDetalle.id)}
        />
      )}
      {swUpdateWorker && (
        <div role="status" className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-2xl dark:bg-white dark:text-slate-900 lg:bottom-6">
          <span>{t("app.actualizacionDisponible")}</span>
          <button
            onClick={aplicarActualizacion}
            className="ml-3 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-orange-600"
          >
            {t("app.actualizarAhora")}
          </button>
        </div>
      )}
    </div>
  );
}
