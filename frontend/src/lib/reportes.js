import { API_BASE_URL } from "./useApi.js";

const QUEUE_KEY = "donostiahoy:reportes-pendientes";

export function leerReportesPendientes() {
  try {
    const datos = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}

function guardarPendientes(items) {
  try {
    if (items.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-50)));
    else localStorage.removeItem(QUEUE_KEY);
  } catch {}
}

function esErrorDeRed(error) {
  return !navigator.onLine || /failed to fetch|networkerror|load failed|timeout/i.test(error?.message || "");
}

export async function enviarReporte(payload) {
  try {
    const response = await fetch(`${API_BASE_URL}/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "No se pudo enviar el aviso.");
    return { estado: "enviado" };
  } catch (error) {
    if (esErrorDeRed(error)) {
      guardarPendientes([...leerReportesPendientes(), { ...payload, createdAt: new Date().toISOString() }]);
      return { estado: "pendiente" };
    }
    throw error;
  }
}

export async function sincronizarReportesPendientes() {
  const pendientes = leerReportesPendientes();
  if (!pendientes.length) return 0;
  const restantes = [];
  let enviados = 0;
  for (const item of pendientes) {
    try {
      const response = await fetch(`${API_BASE_URL}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (response.ok) { enviados++; continue; }
      if (response.status < 500 && response.status !== 429) continue;
      restantes.push(item);
    } catch {
      restantes.push(item);
    }
  }
  guardarPendientes(restantes);
  return enviados;
}
