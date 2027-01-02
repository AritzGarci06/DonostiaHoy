import test from "node:test";
import assert from "node:assert/strict";
import { detectarAccesibilidad } from "../src/accesibilidad.js";

test("detecta menciones explícitas sin inventar datos", () => {
  assert.deepEqual(detectarAccesibilidad("El recinto cuenta con silla de ruedas y baño adaptado"), [
    "silla_ruedas", "bano_adaptado",
  ]);
  assert.deepEqual(detectarAccesibilidad("Irisgarritasuna: gurpil-aulki eta komun egokitua"), [
    "silla_ruedas", "bano_adaptado", "accesible",
  ]);
  assert.deepEqual(detectarAccesibilidad("Concierto gratuito con entrada libre"), []);
  assert.deepEqual(detectarAccesibilidad(null, undefined, ""), []);
});
