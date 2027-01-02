import test from "node:test";
import assert from "node:assert/strict";
import { fusionarEventos } from "../src/sources.js";

function eventoBase(overrides = {}) {
  return {
    id: "abc",
    titulo: "Mercado de Navidad",
    fecha: "2026-12-04",
    hora: "11:00",
    lugar: "Pº Urumea",
    fuente: "Donostia.eus",
    ...overrides,
  };
}

test("deduplica el mismo evento de dos fuentes y conserva ambas", () => {
  const fusionados = fusionarEventos([
    [eventoBase({ descripcion: "Descripción municipal" })],
    [eventoBase({ fuente: "Donostia Kultura", precio: "Gratis" })],
  ]);
  assert.equal(fusionados.length, 1);
  assert.equal(fusionados[0].descripcion, "Descripción municipal");
  assert.equal(fusionados[0].precio, "Gratis");
  assert.deepEqual(fusionados[0].fuentes, ["Donostia.eus", "Donostia Kultura"]);
});

test("no sobrescribe coordenadas fiables con llamadas a Translate", () => {
  const coords = { lat: 43.322714, lon: -1.980662, fuente: "Ayuntamiento de Donostia", precision: "building" };
  const fusionados = fusionarEventos([
    [eventoBase({ coords, traducciones: { eu: { titulo: "Gabonetako Azoka" } } })],
    [eventoBase({ fuente: "Kursaal", coords: { lat: 43.32, lon: -1.98, precision: "ambiguous" } })],
  ]);
  assert.equal(fusionados.length, 1);
  assert.deepEqual(fusionados[0].coords, coords);
  assert.equal(fusionados[0].traducciones.eu.titulo, "Gabonetako Azoka");
});

test("reemplaza un recinto genérico por el edificio concreto", () => {
  const fusionados = fusionarEventos([
    [eventoBase({ lugar: "Club", recinto: "Club", coords: { lat: 43.31, lon: -2.00, precision: "ambiguous" } })],
    [eventoBase({ fuente: "Donostia Kultura", recinto: "Victoria Eugenia Antzokia", coords: { lat: 43.322714, lon: -1.980662, precision: "building" } })],
  ]);
  assert.equal(fusionados[0].recinto, "Victoria Eugenia Antzokia");
  assert.equal(fusionados[0].coords.precision, "building");
});
