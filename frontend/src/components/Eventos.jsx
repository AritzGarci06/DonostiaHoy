import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import EventoCard from "./EventoCard.jsx";
import { API_BASE_URL, useFetch } from "../lib/useApi.js";
import { distanciaKm } from "../lib/geo.js";
import { eventoEnIdioma } from "../lib/i18nEventos.js";

const PRECIO = ["todos", "gratis", "dePago"];
const FILTROS_KEY = "donostiahoy:filtros-eventos";

function leerFiltrosGuardados() {
  try {
    const guardados = JSON.parse(localStorage.getItem(FILTROS_KEY) || "{}");
    return guardados && typeof guardados === "object" ? guardados : {};
  } catch {
    return {};
  }
}

export default function Eventos({ fecha, setFecha, onOpenEvento }) {
  const { t, i18n } = useTranslation();
  const { data, error, loading, recargar, offline } = useFetch("/events");
  const guardados = leerFiltrosGuardados();
  const [tipo, setTipo] = useState(guardados.tipo || "todos");
  const [lugar, setLugar] = useState(guardados.lugar || "todos");
  const [precio, setPrecio] = useState(PRECIO.includes(guardados.precio) ? guardados.precio : "todos");
  const [orden, setOrden] = useState(["hora", "gratis", "precio", "distancia"].includes(guardados.orden) ? guardados.orden : "hora");
  const [q, setQ] = useState(guardados.q || "");
  const [fechaFin, setFechaFin] = useState(null);
  const [ubicacion, setUbicacion] = useState(null);
  const [radioKm, setRadioKm] = useState(() => {
    const guardado = Number(localStorage.getItem("donostiahoy:radioKm"));
    return [1, 3, 5, 10, 20].includes(guardado) ? guardado : 5;
  });
  const [geoError, setGeoError] = useState("");
  const [soloInfantiles, setSoloInfantiles] = useState(Boolean(guardados.soloInfantiles));
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState("");

  const todos = useMemo(
    () => (data?.eventos || []).map((e) => eventoEnIdioma(e, i18n.language)),
    [data, i18n.language],
  );
  const tipos = useMemo(
    () => [...new Set(todos.map((e) => e.tipo).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [todos],
  );
  const lugares = useMemo(
    () => [...new Set(todos.map((e) => e.lugar).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [todos],
  );

  useEffect(() => {
    setTipo("todos");
    setLugar("todos");
  }, [i18n.language]);

  useEffect(() => {
    try {
      localStorage.setItem("donostiahoy:radioKm", String(radioKm));
      localStorage.setItem(FILTROS_KEY, JSON.stringify({ tipo, lugar, precio, orden, q, soloInfantiles }));
    } catch {}
  }, [radioKm, tipo, lugar, precio, orden, q, soloInfantiles]);
  const fuentesActivas = Object.entries(data?.sources || {}).filter(([, source]) => source.ok).map(([name]) => name);
  const actualizado = data?.updatedAt
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.updatedAt))
    : null;

  const normalizar = (s) => (s || "").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const limiteFecha = fechaFin && fechaFin >= fecha ? fechaFin : null;
  const filtrados = useMemo(() => todos.filter((e) => {
    const inicioEvento = e.fecha || e.fechas?.[0];
    if (fecha && !(e.fecha === fecha || (e.fechas?.length > 1 && fecha >= e.fechas[0] && fecha <= e.fechas[e.fechas.length - 1]))) return false;
    if (limiteFecha && (!inicioEvento || inicioEvento > limiteFecha)) return false;
    if (tipo !== "todos" && e.tipo !== tipo) return false;
    if (lugar !== "todos" && e.lugar !== lugar) return false;
    if (precio === "gratis" && !e.gratis) return false;
    if (precio === "dePago" && e.gratis) return false;
    if (soloInfantiles && normalizar(e.tipoBase || e.tipo) !== "infantil") return false;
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
  }), [todos, fecha, limiteFecha, tipo, lugar, precio, q, soloInfantiles, ubicacion, radioKm, orden]);
  const chips = [
    fecha && { key: "fecha", texto: fecha, limpiar: () => { setFecha(null); setFechaFin(null); } },
    limiteFecha && { key: "fechaFin", texto: `${t("eventos.hastaFecha")} ${limiteFecha}`, limpiar: () => setFechaFin(null) },
    tipo !== "todos" && { key: "tipo", texto: tipo, limpiar: () => setTipo("todos") },
    lugar !== "todos" && { key: "lugar", texto: lugar, limpiar: () => setLugar("todos") },
    precio !== "todos" && { key: "precio", texto: t(`eventos.${precio}`), limpiar: () => setPrecio("todos") },
    q && { key: "q", texto: `“${q}”`, limpiar: () => setQ("") },
    soloInfantiles && { key: "infantiles", texto: t("eventos.soloInfantiles"), limpiar: () => setSoloInfantiles(false) },
    ubicacion && { key: "cercania", texto: `${radioKm} km`, limpiar: () => { setUbicacion(null); if (orden === "distancia") setOrden("hora"); } },
  ].filter(Boolean);
  const hayFiltros = chips.length > 0;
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
    setFechaFin(null);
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
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/10 pb-5">
        <div>
          <p className="text-sm font-semibold text-ria">{t("eventos.subtitulo")}</p>
          <h2 className="font-display mt-1 text-4xl font-extrabold leading-[1.05] text-ink sm:text-5xl">{t("eventos.title")}</h2>
          <p className="mt-2 text-sm text-ink/65">{t("eventos.totalAgenda", { count: data?.count ?? 0 })}</p>
          {fuentesActivas.length > 0 && (
            <p className="mt-1 text-xs text-ink/45">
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
            className="rounded-xl border border-ink/10 bg-surface px-3 py-2.5 text-xs font-bold text-ink hover:border-ria hover:text-ria disabled:opacity-50"
          >
            {refreshing ? t("eventos.actualizando") : t("eventos.revisarCambios")}
          </button>
          <input
            type="date"
            value={fecha || ""}
            onChange={(e) => setFecha(e.target.value || null)}
            aria-label={t("eventos.filtrarFecha")}
            className="rounded-xl border border-ink/10 bg-surface px-3 py-2.5 text-xs font-semibold text-ink"
          />
          {fecha && (
            <input
              type="date"
              value={fechaFin || ""}
              min={fecha}
              onChange={(e) => setFechaFin(e.target.value || null)}
              aria-label={t("eventos.hastaFecha")}
              className="rounded-xl border border-ink/10 bg-surface px-3 py-2.5 text-xs font-semibold text-ink"
            />
          )}
        </div>
      </div>
      {refreshMessage && <p role="status" className="text-xs text-ink/65">{refreshMessage}</p>}

      <div className="card p-4 sm:p-5">
        {offline && (
          <p role="status" className="mb-3 rounded-xl border border-signal/40 bg-signal/10 px-3 py-2 text-xs text-ink">
            {t("common.modoSinConexion")}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto]">
          <label className="relative block">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-ink/40">⌕</span>
            <input
              type="search"
              aria-label={t("eventos.buscarPlaceholder")}
              placeholder={t("eventos.buscarPlaceholder")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-xl border border-ink/10 bg-seafoam/30 py-3 pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-ink/40 focus:border-ria focus:bg-surface"
            />
          </label>
          <select
            aria-label={t("eventos.tipo")}
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="rounded-xl border border-ink/10 bg-seafoam/30 px-3 py-3 text-sm text-ink"
          >
            <option value="todos">{t("eventos.todosTipos")}</option>
            {tipos.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select
            aria-label={t("eventos.lugar")}
            value={lugar}
            onChange={(e) => setLugar(e.target.value)}
            className="rounded-xl border border-ink/10 bg-seafoam/30 px-3 py-3 text-sm text-ink"
          >
            <option value="todos">{t("eventos.todosLugares")}</option>
            {lugares.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select
            aria-label={t("eventos.ordenar")}
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            className="rounded-xl border border-ink/10 bg-seafoam/30 px-3 py-3 text-sm text-ink"
          >
            <option value="hora">{t("eventos.ordenHora")}</option>
            <option value="gratis">{t("eventos.ordenGratis")}</option>
            <option value="precio">{t("eventos.ordenPrecio")}</option>
            {ubicacion && <option value="distancia">{t("eventos.ordenDistancia")}</option>}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-xl bg-seafoam/40 p-1">
            {PRECIO.map((p) => (
              <button
                key={p}
                onClick={() => setPrecio(p)}
                aria-pressed={precio === p}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                  precio === p ? "bg-ria text-paper" : "text-ink/65"
                }`}
              >{t(`eventos.${p}`)}</button>
            ))}
            </div>
            <label className="inline-flex items-center gap-2 rounded-xl border border-ink/10 px-3 py-2 text-xs font-semibold text-ink/70">
              <input type="checkbox" checked={soloInfantiles} onChange={(e) => setSoloInfantiles(e.target.checked)} className="accent-ria" />
              {t("eventos.soloInfantiles")}
            </label>
          </div>
          {hayFiltros && (
            <button onClick={limpiarFiltros} className="px-2 py-2 text-xs font-bold text-ria hover:text-ink">
              {t("eventos.limpiarFiltros")}
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3">
          <button
            type="button"
            onClick={ubicacion ? () => { setUbicacion(null); if (orden === "distancia") setOrden("hora"); } : solicitarUbicacion}
            className="rounded-xl border border-ria/40 bg-seafoam/50 px-3 py-2 text-xs font-bold text-ria hover:bg-seafoam"
          >
            {ubicacion ? t("eventos.quitarCercania") : t("eventos.cercaDeMi")}
          </button>
          {ubicacion && (
            <label className="flex items-center gap-2 text-xs text-ink/65">
              {t("eventos.radio")}
              <select value={radioKm} onChange={(e) => setRadioKm(Number(e.target.value))} className="rounded-lg border border-ink/10 bg-surface px-2 py-1.5 text-ink">
                {[1, 3, 5, 10, 20].map((km) => <option key={km} value={km}>{km} km</option>)}
              </select>
            </label>
          )}
          {ubicacion && <span className="text-[11px] text-ink/45">{t("eventos.ubicacionPrivada")}</span>}
          {geoError && <p role="alert" className="w-full text-xs font-semibold text-signal">{geoError}</p>}
        </div>
      </div>

      {offline && data?.eventos?.length > 0 && (
        <p role="status" className="rounded-xl border border-signal/40 bg-signal/10 px-4 py-2.5 text-xs font-semibold text-ink">
          {t("eventos.datosAntiguos")}
        </p>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label={t("eventos.filtrosGuardados")}>
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.limpiar}
              aria-label={t("eventos.quitarFiltro", { filtro: chip.texto })}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-surface px-3 py-1.5 text-xs font-semibold text-ink/80 hover:border-ria hover:text-ria"
            >
              {chip.texto} <span aria-hidden="true" className="text-ink/40">×</span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((n) => <div key={n} className="h-32 animate-pulse rounded-2xl bg-seafoam/50" />)}
        </div>
      ) : error ? (
        <div className="card p-6 text-center">
          <p className="text-sm font-semibold text-signal">{t("common.error")}: {error}</p>
          <button onClick={recargar} className="mt-3 text-xs font-bold text-ria underline">Reintentar</button>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="font-display text-xl font-bold text-ink">{t("eventos.sinResultados")}</p>
          <p className="mt-1 text-sm text-ink/50">{t("eventos.pruebaOtrosFiltros")}</p>
          {hayFiltros && <button onClick={limpiarFiltros} className="mt-4 rounded-xl bg-seafoam px-4 py-2.5 text-xs font-bold text-ria">{t("eventos.limpiarFiltros")}</button>}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p aria-live="polite" className="text-xs font-semibold text-ink/65">{t("eventos.resultados", { count: filtrados.length })}</p>
            {orden === "gratis" && <span className="text-[10px] font-bold text-ria">{t("eventos.ordenGratis")}</span>}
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
