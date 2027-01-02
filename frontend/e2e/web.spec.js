import { expect, test } from "@playwright/test";

test("los filtros activos se muestran como chips y se guardan al recargar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Eventos$/ }).first().click();
  const buscar = page.getByRole("searchbox");
  await buscar.fill("Azoka");
  await expect(page.getByRole("button", { name: /Quitar/ }).first()).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^Eventos$/ }).first().click();
  await expect(page.getByRole("searchbox")).toHaveValue("Azoka");
  await page.getByRole("button", { name: /Limpiar filtros/ }).first().click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
});

test("el contenido del evento cambia con el idioma de la app", async ({ page }) => {
  await page.goto("/?evento=ssf0vd");
  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toBeVisible();
  await expect(dialogo).toContainText("Mercado de Navidad");
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeHidden();
  await page.getByRole("button", { name: "eu", exact: true }).first().click();
  await page.goto("/?evento=ssf0vd");
  await expect(dialogo).toBeVisible();
  await expect(dialogo).toContainText("Gabonetako Azoka");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "es", exact: true }).first().click();
  await page.goto("/?evento=ssf0vd");
  await expect(dialogo).toContainText("Mercado de Navidad");
});

test("la ficha ofrece Google Calendar y descarga .ics", async ({ page }) => {
  await page.goto("/?evento=ssf0vd");
  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByRole("link", { name: /Google Calendar/ })).toHaveAttribute("href", /calendar\.google\.com/);
  await expect(dialogo.getByRole("button", { name: /descargar \.ics/i })).toBeVisible();
});

test("Noticias puede cargar más titulares", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Noticias$/ }).first().click();
  await expect(page.getByRole("heading", { name: /Noticias de Gipuzkoa|Gipuzkoako berriak|News from Gipuzkoa/ })).toBeVisible({ timeout: 30000 });
  const cargarMas = page.getByRole("button", { name: /Cargar más noticias/ });
  await expect(cargarMas).toBeVisible({ timeout: 30000 });
  await cargarMas.click();
  await expect(cargarMas).toBeVisible();
});

test("muestra un aviso cuando se pierde la conexión", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Hoy en Donostia/ })).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByRole("status").filter({ hasText: /sin conexión|Sin conexión/i }).first()).toBeVisible();
  await page.context().setOffline(false);
});
