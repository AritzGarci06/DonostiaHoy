import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geocodeLugar } from "../src/geocode.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const lugares = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../data/lugares.json"), "utf8"));

test("rechaza lugares ambiguos sin recurrir a internet", async () => {
  assert.equal(await geocodeLugar("Centro"), null);
  assert.equal(await geocodeLugar("Club"), null);
  assert.equal(await geocodeLugar("Donostia"), null);
});

test("resuelve recintos verificados del directorio municipal", async () => {
  const resultado = await geocodeLugar("Kutxa Fundazioa Artegunea");
  assert.equal(resultado.lat, 43.316555);
  assert.equal(resultado.lon, -1.975441);
  assert.equal(resultado.edificio, "TABAKALERA");
  assert.equal(resultado.precision, "building");
});

test("todas las coordenadas curadas están dentro de Donostia", () => {
  for (const [nombre, valor] of Object.entries(lugares)) {
    if (valor.lat == null || valor.lon == null) continue;
    assert.ok(valor.lat > 43.27 && valor.lat < 43.36, `lat fuera de rango: ${nombre}`);
    assert.ok(valor.lon > -2.06 && valor.lon < -1.90, `lon fuera de rango: ${nombre}`);
  }
});
