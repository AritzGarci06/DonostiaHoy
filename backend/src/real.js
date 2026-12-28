import { geocodeLugar } from "./geocode.js";

const ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard";
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; DonostiaHoy/1.0)" };
const cache = new Map();

async function scoreboard(dates) {
  const url = dates ? `${ESPN}?dates=${dates}` : ESPN;
  const entry = cache.get(url);
  if (entry && Date.now() - entry.ts < 1800000) return entry.data;
  try {
    const r = await fetch(url, { headers: HEADERS });
    if (!r.ok) return [];
    const json = await r.json();
    const data = json.events || [];
    cache.set(url, { data, ts: Date.now() });
    return data;
  } catch {
    return [];
  }
}

function formatoLocal(iso) {
  const f = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date(iso));
  const [fecha, hora] = f.split(" ");
  return { fecha, hora };
}

function esReal(evento) {
  const s = JSON.stringify(evento.competitions?.[0]?.competitors || []);
  return /Real Sociedad/i.test(s);
}

function nombrePartido(evento) {
  const comps = evento.competitions?.[0]?.competitors || [];
  const local = comps.find((c) => c.homeAway === "home");
  const visitante = comps.find((c) => c.homeAway === "away");
  return `${local?.team?.shortDisplayName || local?.team?.displayName || "?"} vs ${visitante?.team?.shortDisplayName || visitante?.team?.displayName || "?"}`;
}

export async function obtenerPartidosReal(fecha) {
  let urls = [null];
  if (fecha) {
    // Ventana de ±3 días alrededor de la fecha seleccionada
    const base = new Date(`${fecha}T12:00:00Z`);
    urls = [];
    for (let d = -3; d <= 3; d++) {
      const x = new Date(base);
      x.setUTCDate(x.getUTCDate() + d);
      urls.push(x.toISOString().slice(0, 10).replace(/-/g, ""));
    }
  }

  const resultados = await Promise.all(urls.map(scoreboard));
  const todos = resultados.flat().filter(esReal);
  const vistos = new Set();
  const unicos = todos.filter((e) => {
    if (vistos.has(e.id)) return false;
    vistos.add(e.id);
    return true;
  });

  const eventos = [];
  for (const e of unicos) {
    const comp = e.competitions?.[0] || {};
    const { fecha: f, hora } = formatoLocal(e.date);
    const lugar = comp.venue?.fullName || "Reale Arena";
    const coords = /reale arena|anoeta/i.test(lugar)
      ? { lat: 43.302197, lon: -1.97413, fuente: "Ayuntamiento de Donostia", precision: "building" }
      : await geocodeLugar(lugar.replace(/^Estadio /i, ""));

    eventos.push({
      id: `real-${e.id}`,
      titulo: `⚽ ${nombrePartido(e)}`,
      tipo: "Real Sociedad",
      lugar,
      barrio: lugar,
      hora,
      fecha: f,
      fechas: [f],
      fechaFin: f,
      precio: "Entradas",
      gratis: false,
      enlace: e.links?.[0]?.href || "https://www.realsociedad.eus/es/partidos",
      imagen: comp.competitors?.find((c) => /Real Sociedad/i.test(c.team?.displayName))?.team?.logo || "",
      fuente: "LaLiga · ESPN",
      coords,
      recinto: lugar,
      ubicacionPrecision: coords?.precision || null,
      euskaraz: false,
      esReal: true,
      estado: comp.status?.type?.shortDetail || "",
    });
  }
  return eventos;
}
