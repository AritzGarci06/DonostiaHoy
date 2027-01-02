import { expect, test } from "@playwright/test";

test("Hoy carga la portada y los eventos sin errores de ejecución", async ({ page }) => {
  const errores = [];
  page.on("pageerror", (error) => errores.push(error.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Hoy en Donostia|Gaur Donostian|Today in Donostia/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "DonostiaHoy" })).toBeVisible();
  expect(errores).toEqual([]);
});

test("Mapa muestra marcadores agrupados y abre la ficha al pulsar uno", async ({ page }) => {
  const errores = [];
  page.on("pageerror", (error) => errores.push(error.message));

  await page.goto("/");
  await page.getByRole("button", { name: /^Mapa$/ }).first().click();
  await expect(page.getByRole("heading", { name: /Mapa de eventos|Ekitaldien mapa|Events map/ })).toBeVisible({ timeout: 30000 });
  const marcadores = page.locator(".leaflet-marker-icon");
  await expect(marcadores.first()).toBeVisible({ timeout: 30000 });
  expect(await marcadores.count()).toBeGreaterThan(0);

  await marcadores.first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).toHaveURL(/[?&]evento=/);
  expect(errores).toEqual([]);
});
