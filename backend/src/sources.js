import * as cheerio from "cheerio";
import { geocodeLugar } from "./geocode.js";

const donostiaKulturaUrl = (idioma) => `https://tickets.donostiakultura.eus/list/events?lang=${idioma}&orderby=type`;
const kursaalUrl = (idioma) => `https://www.kursaal.eus/${idioma}/agenda/`;
const kulturklikUrl = (idioma) => `https://kulturklik.euskadi.eus/webkklik00-shagenda/${idioma}/aa58aPublicoWar/agenda/sacarAgenda?locale=${idioma}`;
const DONOSTIA_KULTURA_URL = donostiaKulturaUrl("es");
const KURSAAL_URL = kursaalUrl("es");
const KULTURKLIK_URL = kulturklikUrl("es");
const MONTHS = {
  enero: 0, ene: 0, febrero: 1, feb: 1, marzo: 2, mar: 2, abril: 3, abr: 3,
  mayo: 4, may: 4, junio: 5, jun: 5, julio: 6, jul: 6, agosto: 7, ago: 7,
  septiembre: 8, sep: 8, setiembre: 8, octubre: 9, oct: 9, noviembre: 10, nov: 10,
  diciembre: 11, dic: 11,
};

function hashSimple(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

function normalizar(texto) {
  return (texto || "").toLocaleLowerCase("es")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function donostiaHoy() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

function fechaDesdeTexto(texto, baseFecha = donostiaHoy()) {
  const normal = normalizar(texto);
  const m = normal.match(/\b(\d{1,2})\s+(?:de\s+)?([a-z]+)(?:\s+de)?(?:\s+(\d{4}))?\b/);
  if (!m || !(m[2] in MONTHS)) return null;
  const [baseYear, baseMonth, baseDay] = baseFecha.split("-").map(Number);
  let year = Number(m[3] || baseYear);
  const month = MONTHS[m[2]];
  const day = Number(m[1]);
  if (!m[3]) {
    const baseTime = Date.UTC(baseYear, baseMonth - 1, baseDay);
    let candidate = Date.UTC(year, month, day);
    if (candidate < baseTime - 45 * 86400000) year++;
    else if (candidate > baseTime + 330 * 86400000) year--;
  }
  const date = new Date(Date.UTC(year, month, day));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function extraerFechasKursaal(texto) {
  const base = donostiaHoy();
  const rango = normalizar(texto).match(/del\s+(\d{1,2})\s+al\s+(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})/);
  if (rango && rango[3] in MONTHS) {
    const year = Number(rango[4]);
    const month = MONTHS[rango[3]];
    const format = (day) => `${year}-${String(month + 1).padStart(2, "0")}-${String(Number(day)).padStart(2, "0")}`;
    return [format(rango[1]), format(rango[2])];
  }
  const one = fechaDesdeTexto(texto, base);
  return one ? [one] : [];
}

function estaVigente(evento) {
  const hoy = donostiaHoy();
  const primera = evento.fecha || evento.fechas?.[0];
  const ultima = evento.fechaFin || evento.fechas?.at(-1) || primera;
  if (!primera || ultima < hoy) return false;
  const limite = new Date(`${hoy}T12:00:00Z`);
  limite.setUTCDate(limite.getUTCDate() + 370);
  return primera <= limite.toISOString().slice(0, 10);
}

async function cargarHtml(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "DonostiaHoy/1.0 (+https://github.com/donostiahoy)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(18000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

function tipoDesdeSlug(slug = "") {
  const types = {
    danza: "Danza", teatro: "Teatro", infantil: "Infantil", musica: "Música",
    exposiciones: "Exposiciones", cine: "Cine", literatura: "Literatura", otros: "Otros",
  };
  const key = slug.toLowerCase().replace(/^product_topic_/, "");
  return types[key] || "Cultura";
}

async function completarCoordenadas(eventos, limiteLugares = 20) {
  if (!eventos.length) return eventos;
  const lugares = [...new Set(eventos.map((e) => e.recinto || e.lugar).filter(Boolean))].slice(0, limiteLugares);
  const coordenadas = new Map(await Promise.all(
    lugares.map(async (lugar) => [lugar, await geocodeLugar(lugar)]),
  ));
  for (const evento of eventos) {
    evento.coords = coordenadas.get(evento.recinto || evento.lugar) || null;
    evento.ubicacionPrecision = evento.coords?.precision || null;
  }
  return eventos;
}

export async function obtenerEventosDonostiaKultura(idioma = "es") {
  const fuenteUrl = donostiaKulturaUrl(idioma);
  const html = await cargarHtml(fuenteUrl);
  const $ = cheerio.load(html);
  const eventos = [];

  $(".product_EVENT").each((_, element) => {
    const item = $(element);
    const titulo = item.find("a.title").first().text().trim();
    const lugar = item.find(".location .space").first().text().trim();
    const recinto = item.find(".location .site").first().text().replace(/\s+/g, " ").trim();
    const dateNodes = item.find(".date .day").map((__, day) => $(day).text().trim()).get();
    if (!titulo || !lugar || !dateNodes.length || /cancelad[oa]|suspendid[oa]|anulad[oa]/i.test(item.text())) return;

    const fecha = idioma === "es" ? fechaDesdeTexto(dateNodes[0]) : null;
    if (idioma === "es" && !fecha) return;
    const fechaFin = fecha ? fechaDesdeTexto(dateNodes.at(-1)) || fecha : null;
    const hora = item.find(".date .time").first().text().trim() || "Consultar";
    const titleLink = item.find("a.title").attr("href") || "";
    const productLink = item.find("a.product_link").attr("href") || "";
    const enlace = productLink || titleLink;
    const productId = `${titleLink} ${productLink}`.match(/productId=(\d+)/)?.[1];
    if (!productId) return;
    const slug = (item.attr("class") || "").match(/product_topic_([^\s]+)/)?.[1];
    const descripcion = item.find(".description").text().replace(/\s+/g, " ").trim();
    const evento = {
      id: hashSimple(`${normalizar(titulo)}-${fecha}`),
      clave: productId,
      idioma,
      titulo,
      tipo: tipoDesdeSlug(slug),
      lugar,
      recinto: recinto || lugar,
      barrio: lugar,
      hora,
      fecha,
      fechas: fecha ? (fechaFin !== fecha ? [fecha, fechaFin] : [fecha]) : [],
      fechaFin,
      precio: "Consultar",
      gratis: /gratis|doan|free/i.test(item.text()),
      enlace: new URL(enlace, fuenteUrl).href,
      imagen: item.find(".product_image").attr("data-original") || item.find(".product_image").attr("src") || "",
      descripcion: descripcion.slice(0, 700),
      fuente: "Donostia Kultura",
      fuenteUrl,
      actualizado: new Date().toISOString(),
    };
    if (idioma === "es" ? estaVigente(evento) : true) eventos.push(evento);
  });

  return idioma === "es" ? completarCoordenadas(eventos) : eventos;
}

export async function obtenerEventosKursaal(idioma = "es") {
  const fuenteUrl = kursaalUrl(idioma);
  const html = await cargarHtml(fuenteUrl);
  const $ = cheerio.load(html);
  const eventos = [];

  $(".snippet_nuevo").each((_, element) => {
    const item = $(element);
    const titulo = item.find(".info h2.titulo a").first().text().trim();
    const enlace = item.find(".info h2.titulo a").attr("href") || "";
    const fechaTexto = item.find(".info .fecha").text().replace(/\s+/g, " ").trim();
    const slug = enlace.match(/\/agenda\/([^/?#]+)/)?.[1];
    if (!titulo || !fechaTexto || !enlace || !slug || /cancelad[oa]|suspendid[oa]|anulad[oa]/i.test(item.text())) return;

    // Las fechas canónicas se parsean solo de la versión en español
    const fechas = idioma === "es" ? extraerFechasKursaal(fechaTexto) : [];
    if (idioma === "es" && !fechas.length) return;
    const hora = fechaTexto.match(/\b([01]?\d|2[0-3]):[0-5]\d\b/)?.[0] || "Consultar";
    const fecha = fechas[0] || null;
    const evento = {
      id: hashSimple(`${normalizar(titulo)}-${fecha}`),
      clave: slug,
      idioma,
      titulo,
      tipo: "Cultura",
      lugar: "Kursaal",
      recinto: "Kursaal",
      barrio: "Centro",
      hora,
      fecha,
      fechas,
      fechaFin: fechas.at(-1) || null,
      precio: "Consultar",
      gratis: false,
      enlace: new URL(enlace, fuenteUrl).href,
      imagen: item.find(".foto img").attr("src") || "",
      descripcion: item.find(".info .descripcion, .info .texto").text().replace(/\s+/g, " ").trim().slice(0, 700),
      fuente: "Kursaal",
      fuenteUrl,
      actualizado: new Date().toISOString(),
    };
    if (idioma === "es" ? estaVigente(evento) : true) eventos.push(evento);
  });

  return idioma === "es" ? completarCoordenadas(eventos, 1) : eventos;
}

export async function obtenerEventosKulturklik(idioma = "es") {
  const fuenteUrl = kulturklikUrl(idioma);
  const html = await cargarHtml(fuenteUrl);
  const $ = cheerio.load(html);
  const eventos = [];
  let posicion = 0;

  $(".resultado > li").each((_, element) => {
    const item = $(element);
    const tituloLink = item.find("h4 a").first();
    const titulo = tituloLink.text().trim();
    const enlace = tituloLink.attr("href") || "";
    const detalles = item.find("ul.detalles li").map((__, node) => $(node).text().replace(/\s+/g, " ").trim()).get();
    const lugarTexto = detalles[0] || "";
    const ciudad = lugarTexto.match(/\[([^\]]+)\]/)?.[1] || lugarTexto;
    if (!titulo || !lugarTexto || !/^(?:donostia|san sebasti[aá]n)\b/i.test(ciudad.trim())
      || /cancelad[oa]|suspendid[oa]|anulad[oa]/i.test(item.text())) return;

    const fechaMatch = enlace.match(/\/(?:evento|ekitaldia)\/(\d{4})\/(\d{2})\/(\d{2})\//);
    if (!fechaMatch) return;
    const fecha = `${fechaMatch[1]}-${fechaMatch[2]}-${fechaMatch[3]}`;
    const lugar = lugarTexto.replace(/\s*\[[^\]]+\]\s*$/, "").trim();
    const hora = detalles[1] || "Consultar";
    const image = item.find("img").attr("src") || "";
    const evento = {
      id: hashSimple(`${normalizar(titulo)}-${fecha}`),
      clave: `${fecha}#${posicion++}`,
      idioma,
      titulo,
      tipo: item.find("p.filtro").text().replace(/\([^)]*\)/g, "").trim() || "Cultura",
      lugar,
      recinto: lugar,
      barrio: lugar,
      hora,
      fecha,
      fechas: [fecha],
      fechaFin: fecha,
      precio: "Consultar",
      gratis: false,
      enlace: new URL(enlace, fuenteUrl).href,
      imagen: image ? new URL(image, fuenteUrl).href : "",
      descripcion: item.find(".descripcion").text().replace(/\s+/g, " ").trim().slice(0, 700),
      fuente: "Kulturklik",
      fuenteUrl,
      actualizado: new Date().toISOString(),
    };
    if (estaVigente(evento)) eventos.push(evento);
  });

  return idioma === "es" ? completarCoordenadas(eventos, 10) : eventos;
}

export const fuentesAgenda = {
  DonostiaKultura: DONOSTIA_KULTURA_URL,
  Kursaal: KURSAAL_URL,
  Kulturklik: KULTURKLIK_URL,
  Tabakalera: "https://www.tabakalera.eus/es/agenda-cultural-san-sebastian/",
};

function mismaActividad(a, b) {
  const dateA = a.fecha || a.fechas?.[0] || "";
  const dateB = b.fecha || b.fechas?.[0] || "";
  if (!dateA || dateA !== dateB) return false;
  const placeA = normalizar(a.lugar);
  const placeB = normalizar(b.lugar);
  if (!placeA || !placeB || !(placeA.includes(placeB) || placeB.includes(placeA))) return false;
  if (a.hora && b.hora && a.hora !== "Consultar" && b.hora !== "Consultar" && a.hora !== b.hora) return false;
  const titleA = normalizar(a.titulo);
  const titleB = normalizar(b.titulo);
  if (titleA === titleB) return true;
  const ignored = new Set(["el", "la", "los", "las", "de", "del", "y", "en", "un", "una", "the"]);
  const wordsA = new Set(titleA.split(" ").filter((word) => word.length > 2 && !ignored.has(word)));
  const wordsB = new Set(titleB.split(" ").filter((word) => word.length > 2 && !ignored.has(word)));
  const common = [...wordsA].filter((word) => wordsB.has(word)).length;
  return common >= 2 && common / Math.min(wordsA.size, wordsB.size) >= 0.6;
}

export function fusionarEventos(fuentes) {
  const eventos = [];
  const index = new Map();
  for (const evento of fuentes.flat()) {
    const key = `${normalizar(evento.titulo)}|${evento.fecha || evento.fechas?.[0] || ""}`;
    const existente = index.get(key) || eventos.find((candidate) => mismaActividad(candidate, evento));
    if (!existente) {
      index.set(key, evento);
      eventos.push(evento);
      continue;
    }
    for (const [field, value] of Object.entries(evento)) {
      if (field === "recinto" && value && existente.recinto === existente.lugar && value !== evento.lugar) {
        existente.recinto = value;
        continue;
      }
      if (field === "coords" && value && (!existente.coords || existente.coords.precision === "ambiguous")) {
        existente.coords = value;
        continue;
      }
      if ((existente[field] == null || existente[field] === "") && value != null && value !== "") {
        existente[field] = value;
      }
    }
    existente.fuentes = [...new Set([...(existente.fuentes || [existente.fuente]), evento.fuente])];
  }
  return eventos;
}
