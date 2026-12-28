const KEY = "donostiahoy:plan";

function leerPlanes() {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

export function getPlan(fecha) {
  return leerPlanes()[fecha] || [];
}

export function togglePlan(evento, fecha) {
  const planes = leerPlanes();
  const dia = fecha || evento.fecha || evento.fechas?.[0];
  if (!dia) return [];
  const actual = planes[dia] || [];
  planes[dia] = actual.includes(evento.id)
    ? actual.filter((id) => id !== evento.id)
    : [...actual, evento.id];
  localStorage.setItem(KEY, JSON.stringify(planes));
  window.dispatchEvent(new CustomEvent("donostiahoy:plan", { detail: { fecha: dia } }));
  return planes[dia];
}
