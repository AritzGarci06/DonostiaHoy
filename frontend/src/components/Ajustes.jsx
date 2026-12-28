import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconCheck, IconSparkles } from "./icons.jsx";
import { activarNotificaciones, desactivarNotificaciones, estadoNotificaciones } from "../lib/push.js";
import { useFetch } from "../lib/useApi.js";

const IDIOMAS = [
  { code: "es", label: "Castellano", flag: "🇪🇸" },
  { code: "eu", label: "Euskera", flag: "🟢" },
  { code: "en", label: "English", flag: "🇬🇧" },
];

export default function Ajustes({
  dark, setDark, preferences, onChangePreferences, user, authConfigured,
  onSignIn, onSignOut, syncing, syncError, onClearSyncError,
}) {
  const { t, i18n } = useTranslation();
  const [pushOn, setPushOn] = useState(false);
  const [pushError, setPushError] = useState("");
  const [pushLoading, setPushLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");
  const { data: eventsData } = useFetch("/events");
  const categories = eventsData?.tipos?.length
    ? eventsData.tipos
    : ["Cine", "Cultura", "Danza", "Deporte", "Exposiciones", "Infantil", "Música", "Teatro"];
  const selectedCategories = preferences?.categorias || [];

  useEffect(() => {
    estadoNotificaciones().then(setPushOn).catch(() => {});
  }, []);

  const togglePush = async () => {
    setPushError("");
    setPushLoading(true);
    try {
      if (pushOn) { await desactivarNotificaciones(); setPushOn(false); }
      else { await activarNotificaciones(); setPushOn(true); }
      onChangePreferences?.({ avisoDiario: !pushOn });
    } catch (e) {
      setPushError(e.message);
    } finally {
      setPushLoading(false);
    }
  };

  const submitLogin = async (event) => {
    event.preventDefault();
    setAccountError("");
    setAccountMessage("");
    setAccountLoading(true);
    try {
      await onSignIn(email.trim());
      setAccountMessage(t("ajustes.enlaceEnviado"));
    } catch (error) {
      setAccountError(error.message || t("ajustes.errorCuenta"));
    } finally {
      setAccountLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAccountError("");
    setSigningOut(true);
    try {
      await onSignOut();
      setAccountMessage(t("ajustes.sesionCerrada"));
    } catch (error) {
      setAccountError(error.message || t("ajustes.errorCuenta"));
    } finally {
      setSigningOut(false);
    }
  };

  const checkForUpdate = () => {
    setUpdateChecking(true);
    setUpdateMessage("");
    if (typeof window.checkForAppUpdate === "function") {
      window.checkForAppUpdate();
      setUpdateMessage(t("ajustes.comprobandoActualizacion"));
    } else {
      setUpdateMessage(t("ajustes.actualizacionNoDisponible"));
    }
    setTimeout(() => setUpdateChecking(false), 2000);
  };

  const toggleCategory = (category) => {
    const next = selectedCategories.includes(category)
      ? selectedCategories.filter((item) => item !== category)
      : [...selectedCategories, category];
    onChangePreferences?.({ categorias: next });
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("ajustes.subtitulo")}</p>
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t("ajustes.title")}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("ajustes.intro")}</p>
      </div>

      <section className="card p-5">
        <div className="mb-4">
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("ajustes.idioma")}</h3>
          <p className="mt-1 text-xs text-slate-400">{t("ajustes.idiomaAyuda")}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {IDIOMAS.map((lang) => {
            const active = i18n.language === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => onChangePreferences?.({ idioma: lang.code })}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all ${
                    active
                      ? "border-orange-300 bg-orange-50/70 dark:border-orange-800 dark:bg-orange-950/40"
                      : "border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
                  }`}
                  aria-pressed={active}
                >
                <span className="text-2xl">{lang.flag}</span>
                <span className={`font-semibold text-sm ${active ? "text-orange-700 dark:text-orange-400" : "text-slate-700 dark:text-slate-200"}`}>
                  {lang.label}
                </span>
                {active && <IconCheck className="w-4 h-4 ml-auto text-orange-600" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("ajustes.intereses")}</h3>
          <p className="mt-1 text-xs text-slate-400">{t("ajustes.interesesAyuda")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => {
            const active = selectedCategories.includes(category);
            return (
              <button
                key={category}
                type="button"
                onClick={() => toggleCategory(category)}
                aria-pressed={active}
                className={`rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-300"
                    : "border-slate-200 bg-white text-slate-500 hover:border-orange-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {active && <span className="mr-1.5">✓</span>}{category}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-slate-400">{t("ajustes.interesesNota")}</p>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-lg dark:bg-sky-950">✉️</div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("ajustes.cuenta")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{t("ajustes.cuentaAyuda")}</p>
          </div>
        </div>
        {!authConfigured ? (
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {t("ajustes.cuentaNoConfigurada")}
            <code className="mt-2 block break-all text-[10px]">VITE_SUPABASE_URL · VITE_SUPABASE_ANON_KEY</code>
          </div>
        ) : user ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{user.email}</p>
              <p className="mt-1 text-[11px] text-slate-400">
                {syncing ? t("ajustes.sincronizando") : t("ajustes.cuentaSincronizada")}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {signingOut ? t("ajustes.procesando") : t("ajustes.cerrarSesion")}
            </button>
          </div>
        ) : (
          <form onSubmit={submitLogin} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="account-email">{t("ajustes.email")}</label>
            <input
              id="account-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("ajustes.email")}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={accountLoading}
              className="rounded-xl bg-slate-900 px-5 py-3 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
            >
              {accountLoading ? t("ajustes.procesando") : t("ajustes.enviarEnlace")}
            </button>
          </form>
        )}
        {accountMessage && <p role="status" className="mt-3 text-xs font-semibold text-emerald-600">{accountMessage}</p>}
        {(accountError || syncError) && (
          <div role="alert" className="mt-3 flex items-start justify-between gap-3 text-xs text-red-600">
            <span>{accountError || syncError}</span>
            {syncError && <button type="button" onClick={onClearSyncError} className="font-bold underline">{t("ajustes.cerrar")}</button>}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="card flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("ajustes.notificaciones")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{t("ajustes.notificacionesAyuda")}</p>
            </div>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${pushOn ? "bg-emerald-100 dark:bg-emerald-950" : "bg-slate-100 dark:bg-slate-800"}`}>
              🔔
            </span>
          </div>
          <button
            onClick={togglePush}
            disabled={pushLoading}
            aria-pressed={pushOn}
            className={`w-full rounded-xl px-4 py-3 text-xs font-extrabold transition-colors ${
              pushOn ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            }`}
          >
            {pushLoading ? t("ajustes.procesando") : pushOn ? t("ajustes.activadas") : t("ajustes.activar")}
          </button>
        </section>

        <section className="card flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("ajustes.tema")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{t("ajustes.temaAyuda")}</p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-lg dark:bg-indigo-950">
              {dark ? "🌙" : "☀️"}
            </span>
          </div>
          <button
            onClick={() => setDark(!dark)}
            className="w-full rounded-xl bg-slate-100 px-4 py-3 text-xs font-extrabold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {dark ? t("ajustes.temaClaro") : t("ajustes.temaOscuro")}
          </button>
        </section>
      </div>

      {pushError && <p className="text-xs text-red-600">{pushError}</p>}

      <section className="card flex items-start gap-4 p-5 sm:p-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
          <IconSparkles className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("ajustes.privacidad")}</h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {user ? t("ajustes.privacidadCuenta") : t("ajustes.privacidadAyuda")}
          </p>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">🔄</div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("ajustes.actualizacion")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{t("ajustes.actualizacionAyuda")}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={checkForUpdate}
          disabled={updateChecking}
          className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
        >
          {updateChecking ? t("ajustes.comprobandoActualizacion") : t("ajustes.comprobarActualizacion")}
        </button>
        {updateMessage && <p role="status" className="mt-3 text-xs text-slate-500 dark:text-slate-400">{updateMessage}</p>}
      </section>
    </div>
  );
}
