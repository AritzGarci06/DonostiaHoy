import { describe, expect, it } from "vitest";
import { eventoEnIdioma } from "../i18nEventos.js";

const evento = {
  id: "abc",
  titulo: "Mercado de Navidad",
  descripcion: "Puertos y artesanía",
  tipo: "Fiestas",
  lugar: "Pº Urumea",
  recinto: "Pº Urumea",
  precio: "Gratis",
  gratis: true,
  fecha: "2026-12-04",
  coords: { lat: 43.32, lon: -1.98 },
  traducciones: {
    eu: { titulo: "Gabonetako Azoka", descripcion: "Portuak eta eskulanak", tipo: "Jaiak" },
    en: { titulo: "Christmas Market", tipo: "" },
  },
};

describe("eventoEnIdioma", () => {
  it("devuelve el evento original en español", () => {
    expect(eventoEnIdioma(evento, "es")).toBe(evento);
    expect(eventoEnIdioma(evento, "es-ES")).toBe(evento);
  });

  it("aplica las traducciones disponibles sin mutar el original", () => {
    const resultado = eventoEnIdioma(evento, "eu");
    expect(resultado.titulo).toBe("Gabonetako Azoka");
    expect(resultado.descripcion).toBe("Portuak eta eskulanak");
    expect(resultado.tipo).toBe("Jaiak");
    expect(resultado.tipoBase).toBe("Fiestas");
    expect(resultado.id).toBe("abc");
    expect(resultado.coords).toEqual(evento.coords);
    expect(evento.titulo).toBe("Mercado de Navidad");
  });

  it("respalda campos vacíos o ausentes al español", () => {
    const resultado = eventoEnIdioma(evento, "en");
    expect(resultado.titulo).toBe("Christmas Market");
    expect(resultado.tipo).toBe("Fiestas");
    expect(resultado.descripcion).toBe("Puertos y artesanía");
  });

  it("devuelve el original si no hay traducciones para el idioma", () => {
    expect(eventoEnIdioma(evento, "fr")).toBe(evento);
    expect(eventoEnIdioma(null, "eu")).toBeNull();
  });
});
