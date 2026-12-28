import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import EventoCard from "./EventoCard.jsx";
import { API_BASE_URL, useFetch } from "../lib/useApi.js";
import { distanciaKm } from "../lib/geo.js";

const PRECIO = ["todos", "gratis", "dePago"];

export default function Eventos({ fecha, setFecha, onOpenEvento }) {
  const { t } = useTranslation();
  const { data, error, loading, recargar, offline } = useFetch("/events");
  const [tipo, setTipo] = useState("todos");
  const [lugar, setLugar] = useState("todos");
  const [precio, setPrecio] = useState("todos");
  const [orden, setOrden] = useState("hora");
  const [q, setQ] = useState("");
  const [ubicacion, setUbicacion] = useState(null);
  const [radioKm, setRadioKm] = useState(5);
  const [geoError, setGeoError] = useState("");
  const [soloInfantiles, setSoloInfantiles] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState("");

  const todos = data?.eventos || [];
  const tipos = data?.tipos || [];
  const lugares = data?.lugares || [];
  const fuentesActivas = Object.entries(data?.sources || {}).filter(([, source]) => source.ok).map(([name]) => name);
  const actualizado = data?.updatedAt
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.updatedAt))
    : null;

  const normalizar = (s) => (s || "").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const filtrados = useMemo(() => todos.filter((e) => {
    if (fecha && !(e.fecha === fecha || (e.fechas?.length > 1 && fecha >= e.fechas[0] && fecha <= e.fechas[e.fechas.length - 1]))) return false;
    if (tipo !== "todos" && e.tipo !== tipo) return false;
    if (lugar !== "todos" && e.lugar !== lugar) return false;
    if (precio === "gratis" && !e.gratis) return false;
    if (precio === "dePago" && e.gratis) return false;
    if (soloInfantiles && normalizar(e.tipo) !== "infantil") return false;
    if (ubicacion) {
      const km = distanciaKm(ubicacion, e.coords);
      if (km == null || km > radioKm) return false;
    }
    if (q) {
      const s = normalizar(q);
      if (![e.titulo, e.lugar, e.recinto, e.tipo, e.descripcion].some((v) => normalizar(v).includes(s))) return false;
    }
    return true;
  }).sort((a, b) => {
    if (orden === "distancia" && ubicacion) {
      return distanciaKm(ubicacion, a.coords) - distanciaKm(ubicacion, b.coords);
    }
    if (orden === "gratis" && a.gratis !== b.gratis) return a.gratis ? -1 : 1;
    if (orden === "precio") {
      if (a.gratis !== b.gratis) return a.gratis ? -1 : 1;
      const precioA = Number(String(a.precio || "").replace(",", ".").match(/\d+(?:\.\d+)?/)?.[0] || Infinity);
      const precioB = Number(String(b.precio || "").replace(",", ".").match(/\d+(?:\.\d+)?/)?.[0] || Infinity);
      if (precioA !== precioB) return precioA - precioB;
    }
    const fechaA = a.fecha || a.fechas?.[0] || "";
    const fechaB = b.fecha || b.fechas?.[0] || "";
    return fechaA.localeCompare(fechaB)
      || String(a.hora || "").localeCompare(String(b.hora || ""))
      || String(a.titulo || "").localeCompare(String(b.titulo || ""));
  }), [todos, fecha, tipo, lugar, precio, q, soloInfantiles, ubicacion, radioKm, orden]);
  const hayFiltros = Boolean(fecha || tipo !== "todos" || lugar !== "todos" || precio !== "todos" || q || soloInfantiles || ubicacion);
  const solicitarUbicacion = () => {
    setGeoError("");
    if (!navigator.geolocation) {
      setGeoError(t("eventos.geolocalizacionNoDisponible"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUbicacion({ lat: coords.latitude, lon: coords.longitude });
        setOrden("distancia");
      },
      () => setGeoError(t("eventos.geolocalizacionError")),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };
  const revisarCambios = async () => {
    setRefreshing(true);
    setRefreshMessage("");
    try {
      const response = await fetch(`${API_BASE_URL}/events/refresh`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || t("eventos.errorActualizar"));
      setRefreshMessage(t("eventos.actualizacionIniciada"));
      recargar();
    } catch (refreshError) {
      setRefreshMessage(refreshError.message || t("eventos.errorActualizar"));
    } finally {
      setRefreshing(false);
    }
  };
  const limpiarFiltros = () => {
    setFecha(null);
    setTipo("todos");
    setLugar("todos");
    setPrecio("todos");
    setOrden("hora");
    setQ("");
    setSoloInfantiles(false);
    setUbicacion(null);
    setGeoError("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("eventos.subtitulo")}</p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t("eventos.title")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("eventos.totalAgenda", { count: data?.count ?? 0 })}</p>
          {fuentesActivas.length > 0 && (
            <p className="mt-1 text-[11px] text-slate-400">
              {t("eventos.fuentes", { count: fuentesActivas.length, fuentes: fuentesActivas.join(" · ") })}
              {actualizado && ` · ${t("eventos.actualizado", { fecha: actualizado })}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={revisarCambios}
            disabled={refreshing}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-orange-200 hover:text-orange-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {refreshing ? t("eventos.actualizando") : t("eventos.revisarCambios")}
          </button>
          <input
            type="date"
            value={fecha || ""}
            onChange={(e) => setFecha(e.target.value || null)}
            aria-label={t("eventos.filtrarFecha")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
          {fecha && (
            <button
              onClick={() => setFecha(null)}
              className="rounded-xl px-2 py-2 text-xs font-bold text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950"
            >
              {t("eventos.quitarFecha")}
            </button>
          )}
        </div>
      </div>
      {refreshMessage && <p role="status" className="text-xs text-slate-500 dark:text-slate-400">{refreshMessage}</p>}

      <div className="card p-4 sm:p-5">
        {offline && (
          <p role="status" className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            {t("common.modoSinConexion")}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto]">
          <label className="relative block">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400">⌕</span>
            <input
              type="search"
              aria-label={t("eventos.buscarPlaceholder")}
              placeholder={t("eventos.buscarPlaceholder")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </label>
          <select
            aria-label={t("eventos.tipo")}
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="todos">{t("eventos.todosTipos")}</option>
            {tipos.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select
            aria-label={t("eventos.lugar")}
            value={lugar}
            onChange={(e) => setLugar(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="todos">{t("eventos.todosLugares")}</option>
            {lugares.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select
            aria-label={t("eventos.ordenar")}
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="hora">{t("eventos.ordenHora")}</option>
            <option value="gratis">{t("eventos.ordenGratis")}</option>
            <option value="precio">{t("eventos.ordenPrecio")}</option>
            {ubicacion && <option value="distancia">{t("eventos.ordenDistancia")}</option>}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {PRECIO.map((p) => (
              <button
                key={p}
                onClick={() => setPrecio(p)}
                aria-pressed={precio === p}
                className={`rounded-lg px-3 py-2 text-xs font-extrabold transition-colors ${
                  precio === p ? "bg-white text-orange-600 shadow-sm dark:bg-slate-700 dark:text-orange-300" : "text-slate-500 dark:text-slate-400"
                }`}
              >{t(`eventos.${p}`)}</button>
            ))}
            </div>
            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={soloInfantiles} onChange={(e) => setSoloInfantiles(e.target.checked)} />
              {t("eventos.soloInfantiles")}
            </label>
          </div>
          {hayFiltros && (
            <button onClick={limpiarFiltros} className="px-2 py-2 text-xs font-bold text-slate-500 hover:text-orange-600 dark:text-slate-400">
              {t("eventos.limpiarFiltros")}
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={ubicacion ? () => { setUbicacion(null); if (orden === "distancia") setOrden("hora"); } : solicitarUbicacion}
            className="rounded-xl border border-teal-200 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-900 dark:text-teal-300 dark:hover:bg-teal-950/40"
          >
            {ubicacion ? t("eventos.quitarCercania") : t("eventos.cercaDeMi")}
          </button>
          {ubicacion && (
            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {t("eventos.radio")}
              <select value={radioKm} onChange={(e) => setRadioKm(Number(e.target.value))} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800">
                {[1, 3, 5, 10, 20].map((km) => <option key={km} value={km}>{km} km</option>)}
              </select>
            </label>
          )}
          {ubicacion && <span className="text-[11px] text-slate-400">{t("eventos.ubicacionPrivada")}</span>}
          {geoError && <p role="alert" className="w-full text-xs text-red-600">{geoError}</p>}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((n) => <div key={n} className="h-32 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800" />)}
        </div>
      ) : error ? (
        <div className="card p-6 text-center">
          <p className="text-sm text-red-600">{t("common.error")}: {error}</p>
          <button onClick={recargar} className="mt-3 text-xs font-bold text-orange-600 underline">Reintentar</button>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-base font-extrabold text-slate-700 dark:text-slate-200">{t("eventos.sinResultados")}</p>
          <p className="mt-1 text-sm text-slate-400">{t("eventos.pruebaOtrosFiltros")}</p>
          {hayFiltros && <button onClick={limpiarFiltros} className="mt-4 rounded-xl bg-orange-50 px-4 py-2.5 text-xs font-extrabold text-orange-700 dark:bg-orange-950 dark:text-orange-300">{t("eventos.limpiarFiltros")}</button>}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t("eventos.resultados", { count: filtrados.length })}</p>
            {orden === "gratis" && <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">{t("eventos.ordenGratis")}</span>}
          </div>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {filtrados.map((e) => (
              <EventoCard
                key={e.id}
                evento={e}
                onOpen={onOpenEvento}
                distanceKm={ubicacion ? distanciaKm(ubicacion, e.coords) : null}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
