const KEY = "donostiahoy:favoritos";

export function getFavoritos() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

export function esFavorito(id) {
  return getFavoritos().includes(id);
}

export function toggleFavorito(id) {
  const actual = getFavoritos();
  const nuevo = actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id];
  guardarFavoritos(nuevo);
  return nuevo;
}

export function guardarFavoritos(ids) {
  localStorage.setItem(KEY, JSON.stringify([...new Set(ids)]));
  window.dispatchEvent(new Event("donostiahoy:favoritos"));
}
