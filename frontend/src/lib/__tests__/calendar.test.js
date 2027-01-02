import { afterEach, describe, expect, it, vi } from "vitest";
import { googleCalendarUrl, urlEvento, urlTarjetaEvento } from "../calendar.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("googleCalendarUrl", () => {
  it("genera un enlace con fechas, zona y texto del evento", () => {
    const url = new URL(googleCalendarUrl({
      id: "abc",
      titulo: "Gabonetako Azoka",
      fecha: "2026-12-04",
      hora: "11:00",
      lugar: "Pº Urumea",
    }));
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe("Gabonetako Azoka");
    expect(url.searchParams.get("dates")).toBe("20261204T110000/20261204T123000");
    expect(url.searchParams.get("ctz")).toBe("Europe/Madrid");
    expect(url.searchParams.get("location")).toBe("Pº Urumea");
  });

  it("devuelve cadena vacía si no hay fecha", () => {
    expect(googleCalendarUrl({ titulo: "Sin fecha" })).toBe("");
  });
});

describe("urlEvento", () => {
  it("conserva la base de GitHub Pages y añade ?evento=", () => {
    vi.stubGlobal("window", { location: { href: "https://aritzgarci06.github.io/DonostiaHoy/?tab=mapa#top" } });
    expect(urlEvento("ssf0vd")).toBe("https://aritzgarci06.github.io/DonostiaHoy/?tab=mapa&evento=ssf0vd");
    vi.stubGlobal("window", { location: { href: "https://aritzgarci06.github.io/DonostiaHoy/#top" } });
    expect(urlEvento("ssf0vd")).toBe("https://aritzgarci06.github.io/DonostiaHoy/?evento=ssf0vd");
  });
});

describe("urlTarjetaEvento", () => {
  it("usa el endpoint /api/og cuando hay API pública configurada", () => {
    vi.stubEnv("VITE_API_URL", "https://donostiahoy.onrender.com/api");
    vi.stubGlobal("window", { location: { href: "https://aritzgarci06.github.io/DonostiaHoy/" } });
    expect(urlTarjetaEvento("ssf0vd")).toBe("https://donostiahoy.onrender.com/og?evento=ssf0vd");
  });

  it("recurre a la URL de la app si la API es relativa o no hay id", () => {
    vi.stubEnv("VITE_API_URL", "/api");
    vi.stubGlobal("window", { location: { href: "https://aritzgarci06.github.io/DonostiaHoy/" } });
    expect(urlTarjetaEvento("ssf0vd")).toBe("https://aritzgarci06.github.io/DonostiaHoy/?evento=ssf0vd");
    expect(urlTarjetaEvento(null)).toBe("");
  });
});
