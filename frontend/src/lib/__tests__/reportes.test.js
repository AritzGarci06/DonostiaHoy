import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enviarReporte, leerReportesPendientes, sincronizarReportesPendientes } from "../reportes.js";

const payload = { eventId: "abc", title: "Evento", message: "Falta la hora", email: "" };

beforeEach(() => {
  const datos = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => datos.set(k, v),
    removeItem: (k) => datos.delete(k),
  });
  vi.stubGlobal("navigator", { onLine: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("cola de reportes offline", () => {
  it("envía directamente cuando hay conexión", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) }));
    expect(await enviarReporte(payload)).toEqual({ estado: "enviado" });
    expect(leerReportesPendientes()).toHaveLength(0);
  });

  it("encola si falla la red y reenvía al volver la conexión", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) }));
    expect(await enviarReporte(payload)).toEqual({ estado: "pendiente" });
    expect(leerReportesPendientes()).toHaveLength(1);
    expect(await sincronizarReportesPendientes()).toBe(1);
    expect(leerReportesPendientes()).toHaveLength(0);
  });

  it("descarta avisos inválidos (4xx) en lugar de reintentarlos siempre", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => JSON.stringify([payload]),
      setItem: () => {},
      removeItem: () => {},
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 400 }));
    expect(await sincronizarReportesPendientes()).toBe(0);
  });
});
