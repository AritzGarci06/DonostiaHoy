import express from "express";
import cors from "cors";
import { obtenerEventos } from "./scraper.js";
import { obtenerPartidosReal } from "./real.js";
import { publicKey, addSubscription, removeSubscription, countSubscriptions, enviarResumen, enviarAvisosFavoritos, setFavoritos } from "./push.js";
import {
  fuentesAgenda,
  fusionarEventos,
  obtenerEventosDonostiaKultura,
  obtenerEventosKulturklik,
  obtenerEventosKursaal,
} from "./sources.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detectarAccesibilidad } from "./accesibilidad.js";

const DV_RSS_URL = "https://www.diariovasco.com/rss/2.0?section=gipuzkoa";

async function obtenerNoticias(limite = 12) {
  const r = await fetch(DV_RSS_URL, {
    headers: { "User-Agent": "DonostiaHoy/1.0" },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`RSS respondió ${r.status}`);
  const xml = await r.text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  return items.slice(0, limite).map((item) => {
    const get = (tag) => {
      const m = item.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[(.*?)\\]\\]></${tag}>`, "s"))
        || item.match(new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`, "s"));
      return m ? m[1].trim() : "";
    };
    const getMedia = () => {
      const m = item.match(/<media:content[^>]*url="([^"]*)"/)
        || item.match(/<enclosure[^>]*url="([^"]*)"/);
      return m ? m[1] : "";
    };
    return {
      titulo: get("title"),
      enlace: get("link"),
      fecha: get("pubDate"),
      descripcion: get("description").replace(/<[^>]+>/g, "").slice(0, 200),
      imagen: getMedia(),
    };
  }).filter((n) => n.titulo && n.enlace);
}
const app = express();
const PORT = process.env.PORT || 3001;
const APP_URL = process.env.APP_URL || "https://aritzgarci06.github.io/DonostiaHoy/";
const LAT = 43.3183;
const LON = -2.008;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORTS_FILE = path.resolve(__dirname, "../data/correcciones.json");
const WEATHER_FILE = path.resolve(__dirname, "../data/weather-cache.json");
const sourceStatus = {};
const reportAttempts = new Map();
let lastAgendaRefreshAt = 0;

app.use(cors());
app.use(express.json());

// Cache simple con TTL
const cache = new Map();
async function cached(key, ttl, fn) {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < ttl) return entry.data;
  const data = await fn();
  cache.set(key, { data, ts: Date.now() });
  return data;
}

function hoyDonostia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

function enRango(evento, fecha) {
  if (!fecha) return true;
  if (evento.fecha === fecha) return true;
  if (evento.fechas?.length > 1) {
    return fecha >= evento.fechas[0] && fecha <= evento.fechas[evento.fechas.length - 1];
  }
  return false;
}

function estimarMareas(fechaISO) {
  // Aproximación armónica (M2 + S2) calibrada para la ría de Donostia
  const base = new Date(`${fechaISO}T00:00:00+02:00`).getTime() / 3600000;
  const puntos = [];
  for (let h = 0; h < 24; h += 3) {
    const t = base + h;
    const nivel = 2.0 * Math.cos((2 * Math.PI * (t - 4.2)) / 12.42)
      + 0.65 * Math.cos((2 * Math.PI * (t - 4.2)) / 12.0);
    puntos.push({ hora: `${String(h).padStart(2, "0")}:00`, nivel: Number(nivel.toFixed(2)) });
  }
  return { estimado: true, nota: "Estimación armónica (M2+S2), no dato oficial", puntos };
}

const IDIOMAS_AGENDA = ["es", "eu", "en"];
const CAMPOS_TRADUCIBLES = [
  "titulo", "descripcion", "tipo", "precio", "hora", "lugar", "recinto", "barrio", "gratis",
];

function combinarTraducciones(base, porIdioma) {
  const indice = new Map();
  for (const coleccion of porIdioma) {
    for (const evento of coleccion || []) {
      if (!evento.clave || evento.idioma === "es") continue;
      const key = `${evento.fuente}:${evento.clave}`;
      if (!indice.has(key)) indice.set(key, {});
      const traduccion = {};
      for (const campo of CAMPOS_TRADUCIBLES) {
        const valor = evento[campo];
        if (valor != null && valor !== "") traduccion[campo] = valor;
      }
      indice.get(key)[evento.idioma] = traduccion;
    }
  }
  for (const evento of base) {
    const traducciones = indice.get(`${evento.fuente}:${evento.clave}`);
    if (traducciones && Object.keys(traducciones).length) evento.traducciones = traducciones;
  }
  return base;
}

async function getAgenda() {
  return cached("agenda", 3600000, async () => {
    const providers = [
      ["Donostia.eus", obtenerEventos],
      ["Donostia Kultura", obtenerEventosDonostiaKultura],
      ["Kursaal", obtenerEventosKursaal],
      ["Kulturklik", obtenerEventosKulturklik],
    ];
    const tareas = IDIOMAS_AGENDA.flatMap((idioma) =>
      providers.map(([, load]) => ({ idioma, load: () => load(idioma) }))
    );
    const results = await Promise.allSettled(tareas.map((tarea) => tarea.load()));
    const porIdioma = { es: [], eu: [], en: [] };
    results.forEach((result, index) => {
      if (result.status === "fulfilled") porIdioma[tareas[index].idioma].push(result.value);
    });
    providers.forEach(([name], index) => {
      const result = results[index];
      sourceStatus[name] = {
        ok: result.status === "fulfilled",
        count: result.status === "fulfilled" ? result.value.length : 0,
        updatedAt: new Date().toISOString(),
        error: result.status === "rejected" ? result.reason?.message || "No disponible" : null,
      };
    });
    sourceStatus.Tabakalera = {
      ok: false,
      count: 0,
      updatedAt: new Date().toISOString(),
      error: "El sitio bloquea el acceso automatizado",
    };
    const updatedAt = new Date().toISOString();
    const merged = combinarTraducciones(
      fusionarEventos(porIdioma.es).map((evento) => ({
        ...evento,
        accesibilidadInfo: detectarAccesibilidad(evento.descripcion, evento.accesibilidad),
        actualizado: evento.actualizado || updatedAt,
      })),
      [...porIdioma.eu, ...porIdioma.en]
    );
    if (!merged.length && porIdioma.es.length === 0
      && results.slice(0, providers.length).every((result) => result.status === "rejected")) {
      throw new Error("No se pudo consultar ninguna fuente de agenda");
    }
    return merged;
  });
}

async function getPartidos(fecha) {
  return cached(`partidos-${fecha || "proximos"}`, 1800000, () => obtenerPartidosReal(fecha));
}

async function getEvents(fecha) {
  const [agenda, partidos] = await Promise.all([getAgenda(), getPartidos(fecha)]);
  return [...agenda, ...partidos];
}

async function getWeather() {
  return cached("weather", 1800000, async () => {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=temperature_2m,precipitation,wind_speed_10m,weather_code&daily=sunrise,sunset&timezone=Europe/Madrid&forecast_days=3`;
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
      const weather = await r.json();

      let marine = null;
      try {
        const mUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${LAT}&longitude=${LON}&hourly=wave_height,wave_period,wave_direction&timezone=Europe/Madrid&forecast_days=2`;
        const mr = await fetch(mUrl, { signal: AbortSignal.timeout(10000) });
        if (mr.ok) marine = await mr.json();
      } catch (e) {}

      const hoy = hoyDonostia();
      const resultado = { weather, marine, mareas: estimarMareas(hoy) };
      try { fs.writeFileSync(WEATHER_FILE, JSON.stringify(resultado)); } catch {}
      return resultado;
    } catch (err) {
      try {
        if (fs.existsSync(WEATHER_FILE)) {
          return { ...JSON.parse(fs.readFileSync(WEATHER_FILE, "utf8")), stale: true };
        }
      } catch {}
      throw err;
    }
  });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "DonostiaHoy backend", version: "1.0.0", suscripciones: countSubscriptions() });
});

app.get("/api/events", async (req, res) => {
  try {
    const { fecha, tipo, barrio, gratis, q } = req.query;
    let eventos = await getEvents(fecha);
    if (fecha) eventos = eventos.filter((e) => enRango(e, fecha));
    if (tipo && tipo !== "todos") eventos = eventos.filter((e) => e.tipo.toLowerCase() === tipo.toLowerCase());
    if (barrio) eventos = eventos.filter((e) => e.lugar.toLowerCase().includes(barrio.toLowerCase()));
    if (gratis === "true") eventos = eventos.filter((e) => e.gratis);
    if (gratis === "false") eventos = eventos.filter((e) => !e.gratis);
    if (q) {
      const s = q.toLowerCase();
      eventos = eventos.filter((e) =>
        e.titulo.toLowerCase().includes(s) || e.lugar.toLowerCase().includes(s) || e.tipo.toLowerCase().includes(s)
      );
    }
    const base = await getEvents(fecha);
    const tipos = [...new Set(base.map((e) => e.tipo))].sort();
    const lugares = [...new Set(base.map((e) => e.lugar).filter(Boolean))].sort();
    const sources = Object.fromEntries(Object.entries(sourceStatus).map(([name, status]) => {
      const url = name === "Donostia.eus" ? "https://www.donostia.eus/es/agenda?delta=60"
        : name === "Donostia Kultura" ? fuentesAgenda.DonostiaKultura
          : name === "Kursaal" ? fuentesAgenda.Kursaal
            : name === "Kulturklik" ? fuentesAgenda.Kulturklik
              : fuentesAgenda.Tabakalera;
      return [name, { ...status, url }];
    }));
    const ultimaActualizacion = Object.values(sources)
      .map((source) => source.updatedAt)
      .filter(Boolean)
      .sort()
      .at(-1) || null;
    res.json({
      count: eventos.length,
      eventos,
      tipos,
      lugares,
      sources,
      updatedAt: ultimaActualizacion,
    });
  } catch (err) {
    res.status(502).json({ error: "No se pudo cargar la agenda", detail: err.message });
  }
});

app.post("/api/events/refresh", (req, res) => {
  const now = Date.now();
  if (now - lastAgendaRefreshAt < 60000) {
    return res.status(429).json({ error: "La agenda se ha actualizado hace poco. Espera un minuto antes de volver a comprobarla." });
  }
  lastAgendaRefreshAt = now;
  cache.delete("agenda");
  for (const key of cache.keys()) {
    if (key.startsWith("partidos-")) cache.delete(key);
  }
  res.json({ ok: true });
});

function escaparHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BOTS_OG = /whatsapp|telegram|twitter|facebook|linkedin|slack|discord|skype|pinterest|reddit|facebookexternalhit|googlebot|bingbot|applebot|duckduckbot|preview|crawler|embed/i;

app.get("/api/og", async (req, res) => {
  const id = String(req.query.evento || "").slice(0, 120);
  if (!BOTS_OG.test(req.get("user-agent") || "")) {
    const destino = new URL(id ? `?evento=${encodeURIComponent(id)}` : "", APP_URL).href;
    return res.redirect(302, destino);
  }
  res.set("Cache-Control", "public, max-age=300");
  let evento = null;
  try {
    const eventos = await getEvents();
    evento = id ? eventos.find((e) => String(e.id) === id) : null;
  } catch {}
  const titulo = evento ? `${evento.titulo} · DonostiaHoy` : "DonostiaHoy 🌅 — Qué hay hoy en Donostia";
  const descripcion = evento
    ? (evento.descripcion || `${evento.lugar || "Donostia"} · ${evento.fecha || ""} ${evento.hora || ""}`).slice(0, 200)
    : "Agenda cultural, noticias de Gipuzkoa, tiempo y mapa de Donostia / San Sebastián.";
  const imagen = evento?.imagen && /^https?:\/\//i.test(evento.imagen) ? evento.imagen : "";
  const canonical = new URL(id ? `?evento=${encodeURIComponent(id)}` : "", APP_URL).href;
  const cabeceras = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<meta name="theme-color" content="#0E6F66">`,
    `<title>${escaparHtml(titulo)}</title>`,
    `<meta name="description" content="${escaparHtml(descripcion)}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="DonostiaHoy">`,
    `<meta property="og:title" content="${escaparHtml(titulo)}">`,
    `<meta property="og:description" content="${escaparHtml(descripcion)}">`,
    `<meta property="og:url" content="${escaparHtml(canonical)}">`,
    `<meta name="twitter:card" content="${imagen ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${escaparHtml(titulo)}">`,
    `<meta name="twitter:description" content="${escaparHtml(descripcion)}">`,
  ];
  if (imagen) {
    cabeceras.push(
      `<meta property="og:image" content="${escaparHtml(imagen)}">`,
      `<meta name="twitter:image" content="${escaparHtml(imagen)}">`
    );
  }
  const html = `<!DOCTYPE html><html lang="es"><head>${cabeceras.join("")}</head>`
    + `<body style="font-family:system-ui,sans-serif;background:#F2F3EE;color:#10242E;padding:32px">`
    + `<h1>${escaparHtml(titulo)}</h1><p>${escaparHtml(descripcion)}</p>`
    + `<p><a href="${escaparHtml(canonical)}" style="color:#0E6F66;font-weight:700">Abrir en DonostiaHoy</a></p>`
    + `</body></html>`;
  res.status(evento || !id ? 200 : 404).type("html").send(html);
});

app.post("/api/reports", (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const attempts = (reportAttempts.get(ip) || []).filter((ts) => now - ts < 60000);
  if (attempts.length >= 5) return res.status(429).json({ error: "Has enviado varios avisos. Prueba de nuevo en un minuto." });
  const { eventId, title, message, email, categoria } = req.body || {};
  if (typeof eventId !== "string" || typeof title !== "string" || typeof message !== "string"
    || !eventId.trim() || !title.trim() || message.trim().length < 8 || message.length > 2000) {
    return res.status(400).json({ error: "Revisa los datos del aviso (el mensaje debe tener al menos 8 caracteres)." });
  }
  if (categoria != null && !["datos", "accesibilidad"].includes(categoria)) {
    return res.status(400).json({ error: "Categoría de aviso no válida." });
  }
  attempts.push(now);
  reportAttempts.set(ip, attempts);
  const report = {
    categoria: categoria === "accesibilidad" ? "accesibilidad" : "datos",
    eventId: eventId.trim().slice(0, 120),
    title: title.trim().slice(0, 300),
    message: message.trim(),
    email: typeof email === "string" ? email.trim().slice(0, 254) : "",
    createdAt: new Date().toISOString(),
  };
  try {
    const reports = fs.existsSync(REPORTS_FILE) ? JSON.parse(fs.readFileSync(REPORTS_FILE, "utf8")) : [];
    reports.push(report);
    fs.mkdirSync(path.dirname(REPORTS_FILE), { recursive: true });
    fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports.slice(-1000), null, 2));
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error("[reports]", error.message);
    res.status(500).json({ error: "No se pudo guardar el aviso." });
  }
});

app.get("/api/news", async (req, res) => {
  try {
    const limite = Math.min(100, Math.max(1, Number(req.query.limit) || 12));
    const noticias = await obtenerNoticias(limite);
    res.json({ count: noticias.length, noticias });
  } catch (err) {
    res.status(502).json({ error: "No se pudieron cargar las noticias", detail: err.message });
  }
});

app.get("/api/weather", async (_req, res) => {
  try {
    res.json(await getWeather());
  } catch (err) {
    res.status(502).json({ error: "No se pudo cargar el tiempo", detail: err.message });
  }
});

app.get("/api/push/vapid", (_req, res) => {
  res.json({ publicKey });
});

app.post("/api/push/subscribe", (req, res) => {
  const { subscription, lang, favoritos } = req.body || {};
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: "Suscripción inválida" });
  }
  const total = addSubscription(subscription, lang, favoritos);
  res.json({ ok: true, suscripciones: total });
});

app.post("/api/push/favoritos", (req, res) => {
  const { endpoint, ids, lang } = req.body || {};
  if (typeof endpoint !== "string" || !endpoint || !Array.isArray(ids)) {
    return res.status(400).json({ error: "Datos inválidos" });
  }
  const ok = setFavoritos(endpoint, ids, lang);
  res.status(ok ? 200 : 404).json({ ok });
});

app.delete("/api/push/subscribe", (req, res) => {
  const { endpoint } = req.body || {};
  const total = removeSubscription(endpoint);
  res.json({ ok: true, suscripciones: total });
});

app.post("/api/push/send", async (_req, res) => {
  try {
    const eventos = await getEvents(hoyDonostia());
    const hoy = hoyDonostia();
    const deHoy = eventos.filter((e) => enRango(e, hoy)).slice(0, 5);
    const resultado = await enviarResumen({
      title: "🌅 DonostiaHoy",
      body: `Hoy en Donostia: ${deHoy.length} eventos. ${deHoy[0]?.titulo || "Descubre la agenda"}`,
      url: "/",
      fecha: hoy,
      eventos: deHoy,
    });
    res.json(resultado);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resumen diario a las 08:00 (hora local de Donostia)
let ultimoEnvio = "";
setInterval(async () => {
  try {
    const ahora = new Date();
    const horaLocal = new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", hour12: false,
    }).format(ahora);
    const dia = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
    if (horaLocal === "08:00" && ultimoEnvio !== dia) {
      ultimoEnvio = dia;
      const eventos = await getEvents(hoyDonostia());
      const hoy = hoyDonostia();
      const deHoy = eventos.filter((e) => enRango(e, hoy)).slice(0, 5);
      await enviarResumen({
        title: "🌅 DonostiaHoy",
        body: `Hoy en Donostia: ${deHoy.length} eventos. ${deHoy[0]?.titulo || "Descubre la agenda"}`,
        url: "/",
        fecha: hoy,
        eventos: deHoy,
      });
      console.log("[push] Resumen diario enviado");
    }
    if (countSubscriptions() > 0) {
      await enviarAvisosFavoritos(await getAgenda());
    }
  } catch (e) {
    console.error("[push]", e.message);
  }
}, 30000);

app.listen(PORT, () => {
  console.log(`DonostiHoy backend running on http://localhost:${PORT}`);
});
