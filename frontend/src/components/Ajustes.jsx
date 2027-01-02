import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconCheck, IconSparkles } from "./icons.jsx";
import { activarNotificaciones, desactivarNotificaciones, estadoNotificaciones } from "../lib/push.js";
import { getFavoritos } from "../lib/favoritos.js";
import { useFetch } from "../lib/useApi.js";
import { obtenerVersion } from "../lib/version.js";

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
  const [signingOut, setSigningOut] = useState(false);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");
  const [version, setVersion] = useState(null);
  const { data: eventsData } = useFetch("/events");
  const categories = eventsData?.tipos?.length
    ? eventsData.tipos
    : ["Cine", "Cultura", "Danza", "Deporte", "Exposiciones", "Infantil", "Música", "Teatro"];
  const selectedCategories = preferences?.categorias || [];

  useEffect(() => {
    estadoNotificaciones().then(setPushOn).catch(() => {});
    obtenerVersion().then(setVersion);
  }, []);

  const togglePush = async () => {
    setPushError("");
    setPushLoading(true);
    try {
      if (pushOn) { await desactivarNotificaciones(); setPushOn(false); }
      else { await activarNotificaciones(i18n.language, getFavoritos()); setPushOn(true); }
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
      <div className="border-b border-ink/10 pb-5">
        <p className="text-sm font-semibold text-ria">{t("ajustes.subtitulo")}</p>
        <h2 className="font-display mt-1 text-4xl font-extrabold leading-[1.05] text-ink sm:text-5xl">{t("ajustes.title")}</h2>
        <p className="mt-2 text-sm text-ink/65">{t("ajustes.intro")}</p>
      </div>

      <section className="card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="font-display text-lg font-bold text-ink">{t("ajustes.idioma")}</h3>
          <p className="mt-1 text-xs text-ink/55">{t("ajustes.idiomaAyuda")}</p>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {IDIOMAS.map((lang) => {
            const active = i18n.language === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => onChangePreferences?.({ idioma: lang.code })}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                  active
                    ? "border-ria bg-seafoam/50 text-ria"
                    : "border-ink/10 bg-seafoam/20 text-ink/70 hover:border-ria/40"
                }`}
                aria-pressed={active}
              >
                <span className="text-2xl">{lang.flag}</span>
                <span className={`text-sm font-semibold ${active ? "text-ria" : "text-ink/80"}`}>
                  {lang.label}
                </span>
                {active && <IconCheck className="ml-auto h-4 w-4 text-ria" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="font-display text-lg font-bold text-ink">{t("ajustes.intereses")}</h3>
          <p className="mt-1 text-xs text-ink/55">{t("ajustes.interesesAyuda")}</p>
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
                className={`rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
                  active
                    ? "border-ria bg-ria text-paper"
                    : "border-ink/10 bg-surface text-ink/65 hover:border-ria/40 hover:text-ria"
                }`}
              >
                {active && <span className="mr-1.5">✓</span>}{category}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-ink/45">{t("ajustes.interesesNota")}</p>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-seafoam text-lg text-ria">✉️</div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-bold text-ink">{t("ajustes.cuenta")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink/55">{t("ajustes.cuentaAyuda")}</p>
          </div>
        </div>
        {!authConfigured ? (
          <div className="mt-4 rounded-xl bg-seafoam/30 p-4 text-xs leading-relaxed text-ink/65">
            {t("ajustes.cuentaNoConfigurada")}
            <code className="mt-2 block break-all text-[10px] text-ink/45">VITE_SUPABASE_URL · VITE_SUPABASE_ANON_KEY</code>
          </div>
        ) : user ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-seafoam/30 p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{user.email}</p>
              <p className="mt-1 text-[11px] text-ink/55">
                {syncing ? t("ajustes.sincronizando") : t("ajustes.cuentaSincronizada")}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="rounded-xl border border-ink/10 bg-surface px-4 py-2.5 text-xs font-bold text-ink/70 hover:border-ria hover:text-ria disabled:opacity-50"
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
              className="min-w-0 flex-1 rounded-xl border border-ink/10 bg-seafoam/30 px-4 py-3 text-sm text-ink outline-none focus:border-ria"
            />
            <button
              type="submit"
              disabled={accountLoading}
              className="rounded-xl bg-ria px-5 py-3 text-xs font-bold text-paper hover:opacity-90 disabled:opacity-50"
            >
              {accountLoading ? t("ajustes.procesando") : t("ajustes.enviarEnlace")}
            </button>
          </form>
        )}
        {accountMessage && <p role="status" className="mt-3 text-xs font-semibold text-ria">{accountMessage}</p>}
        {(accountError || syncError) && (
          <div role="alert" className="mt-3 flex items-start justify-between gap-3 text-xs text-signal">
            <span>{accountError || syncError}</span>
            {syncError && <button type="button" onClick={onClearSyncError} className="font-bold underline">{t("ajustes.cerrar")}</button>}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="card flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">{t("ajustes.notificaciones")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink/55">{t("ajustes.notificacionesAyuda")}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink/45">{t("ajustes.notificacionesFavoritos")}</p>
            </div>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${
              pushOn ? "bg-seafoam text-ria" : "bg-seafoam/40 text-ink/55"
            }`}>
              🔔
            </span>
          </div>
          <button
            onClick={togglePush}
            disabled={pushLoading}
            aria-pressed={pushOn}
            className={`w-full rounded-xl px-4 py-3 text-xs font-bold transition-colors ${
              pushOn ? "bg-seafoam text-ria" : "bg-ria text-paper hover:opacity-90"
            }`}
          >
            {pushLoading ? t("ajustes.procesando") : pushOn ? t("ajustes.activadas") : t("ajustes.activar")}
          </button>
        </section>

        <section className="card flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">{t("ajustes.tema")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink/55">{t("ajustes.temaAyuda")}</p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-seafoam text-lg text-ria">
              {dark ? "🌙" : "☀️"}
            </span>
          </div>
          <button
            onClick={() => setDark(!dark)}
            className="w-full rounded-xl bg-seafoam/40 px-4 py-3 text-xs font-bold text-ink transition-colors hover:bg-seafoam"
          >
            {dark ? t("ajustes.temaClaro") : t("ajustes.temaOscuro")}
          </button>
        </section>
      </div>

      {pushError && <p className="text-xs text-signal">{pushError}</p>}

      <section className="card flex items-start gap-4 p-5 sm:p-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-seafoam text-ria">
          <IconSparkles className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-ink">{t("ajustes.privacidad")}</h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink/65">
            {user ? t("ajustes.privacidadCuenta") : t("ajustes.privacidadAyuda")}
          </p>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-seafoam text-lg text-ria">🔄</div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-bold text-ink">{t("ajustes.actualizacion")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink/55">{t("ajustes.actualizacionAyuda")}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={checkForUpdate}
          disabled={updateChecking}
          className="mt-4 w-full rounded-xl bg-ria px-4 py-3 text-xs font-bold text-paper hover:opacity-90 disabled:opacity-50"
        >
          {updateChecking ? t("ajustes.comprobandoActualizacion") : t("ajustes.comprobarActualizacion")}
        </button>
        {updateMessage && <p role="status" className="mt-3 text-xs text-ink/55">{updateMessage}</p>}
        <p className="mt-3 text-[11px] text-ink/45">
          {t("ajustes.versionActual")}: {version ? `${version.version} · ${version.commit}` : "—"}
        </p>
      </section>
    </div>
  );
}
