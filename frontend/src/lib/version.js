const VERSION_URL = `${import.meta.env.BASE_URL}version.json`;

export function esNativo() {
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

export async function obtenerVersion() {
  try {
    const res = await fetch(`${VERSION_URL}?v=${Date.now()}`, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const datos = await res.json();
    return datos?.version ? datos : null;
  } catch {
    return null;
  }
}

export function iniciarComprobacionActualizaciones() {
  if (!esNativo()) return () => {};
  const comprobar = () => {
    if (document.visibilityState === "visible") window.checkForAppUpdate?.();
  };
  comprobar();
  const intervalo = setInterval(comprobar, 15 * 60 * 1000);
  document.addEventListener("visibilitychange", comprobar);
  return () => {
    clearInterval(intervalo);
    document.removeEventListener("visibilitychange", comprobar);
  };
}
