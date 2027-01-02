import { describe, expect, it } from "vitest";
import { estaEnCurso, minutosRestantes } from "../enCurso.js";

const ahora = new Date("2026-12-04T11:30:00");

describe("estaEnCurso", () => {
  it("marca un evento que empezó hace 20 minutos", () => {
    expect(estaEnCurso({ fecha: "2026-12-04", hora: "11:10" }, ahora)).toBe(true);
  });

  it("no marca eventos pasados ni futuros", () => {
    expect(estaEnCurso({ fecha: "2026-12-04", hora: "09:00" }, ahora)).toBe(false);
    expect(estaEnCurso({ fecha: "2026-12-04", hora: "13:30" }, ahora)).toBe(false);
  });

  it("usa 90 minutos por defecto y no marca si falta fecha u hora", () => {
    expect(estaEnCurso({ fecha: "2026-12-04", hora: "10:30" }, ahora)).toBe(true);
    expect(estaEnCurso({ fecha: "2026-12-04", hora: "10:00" }, ahora)).toBe(true);
    expect(estaEnCurso({ fecha: "2026-12-04", hora: "09:59" }, ahora)).toBe(false);
    expect(estaEnCurso({ fecha: "2026-12-04", hora: "Consultar" }, ahora)).toBe(false);
    expect(estaEnCurso({ fecha: "2026-12-04" }, ahora)).toBe(false);
  });
});

describe("minutosRestantes", () => {
  it("devuelve los minutos hasta el final de la ventana de 90 minutos", () => {
    expect(minutosRestantes({ fecha: "2026-12-04", hora: "11:00" }, ahora)).toBe(60);
    expect(minutosRestantes({ fecha: "2026-12-04", hora: "11:10" }, ahora)).toBe(70);
  });

  it("devuelve null si el evento no está en curso", () => {
    expect(minutosRestantes({ fecha: "2026-12-04", hora: "09:00" }, ahora)).toBeNull();
    expect(minutosRestantes({ fecha: "2026-12-04", hora: "13:30" }, ahora)).toBeNull();
    expect(minutosRestantes({ fecha: "2026-12-04" }, ahora)).toBeNull();
  });
});
