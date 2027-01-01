import * as cheerio from "cheerio";
import { geocodeLugar } from "./geocode.js";

const agendaUrl = (idioma) => `https://www.donostia.eus/${idioma}/agenda?delta=60`;

function parsearPrecio(texto) {
  const t = (texto || "").trim();
  if (/gratuit|free|doan/i.test(t)) return { precio: "Gratis", gratis: true };
  if (/inscripci/i.test(t)) return { precio: "Inscripción", gratis: false };
  return { precio: t || "Consultar", gratis: false };
}

function parsearFecha(texto) {
  const ddmmyyyy = (texto || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  const yyyymmdd = (texto || "").match(/(\d{4})\/(\d{2})\/(\d{2})/);
  if (yyyymmdd) return `${yyyymmdd[1]}-${yyyymmdd[2]}-${yyyymmdd[3]}`;
  return null;
}

function hashSimple(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

export async function obtenerEventos(idioma = "es") {
  const res = await fetch(agendaUrl(idioma), {
    headers: { "User-Agent": "DonostiaHoy/1.0 (+https://github.com/donostiahoy)" },
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok) throw new Error(`Agenda respondió ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  const eventos = [];
  let posicion = 0;
  $(".dtik-event-card").each((_, el) => {
    const card = $(el);
    const titulo = card.find(".dtik-event-card__content__title").text().trim().replace(/^['"]|['"]$/g, "");
    if (!titulo) return;

    const items = card.find(".dtik-event-card__content__item__text").map((__, i) => $(i).text().trim()).get();
    const fechaTexto = items[0] || "";
    const lugar = items[1] || "";
    const hora = items[2] || "";
    const precioTexto = items[3] || "";
    const { precio, gratis } = parsearPrecio(precioTexto);
    const fecha = parsearFecha(fechaTexto);
    const tipo = card.find(".dtik-event-card__content__category").text().trim() || "Otros";
    const enlace = card.find(".dtik-link__text").attr("href") || "";
    const imagen = card.find(".dtik-event-card__image img").attr("src") || "";
    const euskaraz = card.find('img[alt="Euskaraz"]').length > 0;

    // Rango de fechas (DD/MM/YYYY en ES/EN, YYYY/MM/DD en EU)
    const fechas = [...fechaTexto.matchAll(/(\d{2})\/(\d{2})\/(\d{4})/g)]
      .map((m) => `${m[3]}-${m[2]}-${m[1]}`);
    if (!fechas.length) {
      for (const m of fechaTexto.matchAll(/(\d{4})\/(\d{2})\/(\d{2})/g)) fechas.push(`${m[1]}-${m[2]}-${m[3]}`);
    }

    eventos.push({
      id: hashSimple(titulo + fechaTexto),
      clave: `donostia-eus:${posicion++}`,
      idioma,
      titulo,
      tipo,
      lugar,
      recinto: lugar,
      barrio: lugar,
      hora,
      fecha: fecha || fechas[0] || null,
      fechas,
      fechaFin: fechas[1] || fecha || null,
      precio,
      gratis,
      enlace: enlace.startsWith("/") ? `https://www.donostia.eus${enlace}` : enlace,
      imagen: imagen.startsWith("/") ? `https://www.donostia.eus${imagen}` : imagen,
      fuente: "Donostia.eus",
      euskaraz,
    });
  });

  // Geocodificar solo la versión canónica (es); las traducciones no aportan coordenadas
  if (idioma === "es") {
    await Promise.all(eventos.map(async (e) => {
      e.coords = await geocodeLugar(e.lugar);
      e.recinto = e.lugar;
      e.ubicacionPrecision = e.coords?.precision || null;
    }));
  }

  return eventos;
}
