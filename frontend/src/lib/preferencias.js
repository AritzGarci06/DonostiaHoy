const KEY = "donostiahoy:preferencias";

export function leerPreferencias() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || "null");
    return {
      tema: localStorage.getItem("donostiahoy:tema") || "light",
      idioma: "es",
      categorias: [],
      avisoDiario: false,
      ...(stored && typeof stored === "object" ? stored : {}),
    };
  } catch {
    return {
      tema: localStorage.getItem("donostiahoy:tema") || "light",
      idioma: "es",
      categorias: [],
      avisoDiario: false,
    };
  }
}

export function guardarPreferencias(preferencias) {
  localStorage.setItem(KEY, JSON.stringify(preferencias));
  localStorage.setItem("donostiahoy:tema", preferencias.tema === "dark" ? "dark" : "light");
  window.dispatchEvent(new Event("donostiahoy:preferencias"));
}

export function leerPreferenciasLocales() {
  try {
    const stored = localStorage.getItem(KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}
