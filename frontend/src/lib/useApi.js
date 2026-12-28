import { useState, useEffect, useCallback } from "react";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").replace(/\/$/, "");
const API_CACHE_PREFIX = "donostiahoy:api-cache:";

function readCache(path) {
  try {
    const saved = JSON.parse(localStorage.getItem(`${API_CACHE_PREFIX}${path}`) || "null");
    return saved?.data ? saved : null;
  } catch {
    return null;
  }
}

export function getPreviousFavoriteEvents() {
  try {
    const saved = JSON.parse(localStorage.getItem("donostiahoy:previous-favorite-events") || "null");
    return saved?.events || [];
  } catch {
    return [];
  }
}

function writeCache(path, data) {
  try {
    if (path === "/events") {
      const previous = readCache(path)?.data;
      let ids = [];
      try {
        const savedIds = JSON.parse(localStorage.getItem("donostiahoy:favoritos") || "[]");
        if (Array.isArray(savedIds)) ids = savedIds;
      } catch {}
      const favoriteIds = new Set(ids);
      if (previous?.eventos && favoriteIds.size) {
        const events = previous.eventos.filter((event) => favoriteIds.has(event.id));
        if (events.length) {
          localStorage.setItem("donostiahoy:previous-favorite-events", JSON.stringify({
            events,
            savedAt: new Date().toISOString(),
          }));
        }
      }
    }
    localStorage.setItem(`${API_CACHE_PREFIX}${path}`, JSON.stringify({ data, savedAt: new Date().toISOString() }));
  } catch {}
}

export function useFetch(path, deps = []) {
  const [data, setData] = useState(() => readCache(path)?.data || null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(() => !readCache(path));
  const [offline, setOffline] = useState(false);
  const [reintento, setReintento] = useState(0);

  const recargar = useCallback(() => setReintento((n) => n + 1), []);

  useEffect(() => {
    let activo = true;
    const cached = readCache(path);
    if (!cached) setLoading(true);
    setError(null);
    setOffline(false);
    fetch(`${API_BASE_URL}${path}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        writeCache(path, json);
        if (activo) setData(json);
      })
      .catch((e) => {
        if (!activo) return;
        if (cached) {
          setData(cached.data);
          setOffline(true);
        } else {
          setError(e.message);
        }
      })
      .finally(() => { if (activo) setLoading(false); });
    return () => { activo = false; };
  }, [path, reintento, ...deps]);

  return { data, error, loading, recargar, offline, cachedAt: readCache(path)?.savedAt || null };
}

// Fecha local del dispositivo (PC, Android o iOS)
export function hoyISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function sumarDias(iso, dias) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}
