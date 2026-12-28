import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LUGARES_FILE = path.join(__dirname, "../data/lugares.json");

// Caché persistente de coordenadas verificadas (OSM/Photon + Esri)
let lugares = {};
try {
  if (fs.existsSync(LUGARES_FILE)) {
    lugares = JSON.parse(fs.readFileSync(LUGARES_FILE, "utf8"));
  }
} catch {}

const memoria = new Map();

function normalizar(texto) {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[º°]/g, "paseo")
    .replace(/\s+/g, " ")
    .trim();
}

const LUGARES_AMBIGUOS = new Set([
  "centro",
  "club",
  "donostia",
  "donostia san sebastian",
  "paseo urumea + ramon labayen",
]);
const PALABRAS_COMUNES = new Set([
  "de", "del", "la", "las", "el", "los", "y", "en", "san", "sebastian",
  "donostia", "gipuzkoa", "kultur", "etxea", "ke", "k", "e",
  "calle", "paseo", "avenida", "plaza", "pasealekua", "kalea", "hiribidea",
]);

function tokensLugar(texto) {
  return normalizar(texto).split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 1 && !PALABRAS_COMUNES.has(token));
}

function coincideCandidato(consulta, propiedades = {}) {
  const tipo = String(propiedades.type || propiedades.Addr_type || "").toLowerCase();
  if (["city", "district", "county", "state", "country", "locality"].includes(tipo)) return false;
  const queryTokens = tokensLugar(consulta);
  if (!queryTokens.length) return false;
  const candidateText = normalizar([
    propiedades.name,
    propiedades.street,
    propiedades.housenumber,
    propiedades.district,
    propiedades.suburb,
    propiedades.Match_addr,
    propiedades.LongLabel,
    propiedades.address,
  ].filter(Boolean).join(" "));
  const candidateTokens = new Set(tokensLugar(candidateText));
  const matched = queryTokens.filter((token) => candidateTokens.has(token)).length;
  if (queryTokens.length === 1) return matched === 1;
  return matched >= 2 && matched / queryTokens.length >= 0.6;
}

function enDonostia(lat, lon) {
  return lat > 43.27 && lat < 43.36 && lon > -2.06 && lon < -1.90;
}

function guardar(lugar, coords) {
  if (!coords || !enDonostia(coords.lat, coords.lon)) return;
  lugares[lugar] = {
    lat: coords.lat,
    lon: coords.lon,
    fuente: coords.fuente || "Geocodificador",
    precision: coords.precision || "matched-place",
  };
  try { fs.writeFileSync(LUGARES_FILE, JSON.stringify(lugares, null, 2)); } catch {}
}

async function photon(q) {
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=43.3183&lon=-2.008&limit=3`;
    const r = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (!r.ok) return null;
    const data = await r.json();
    for (const f of data.features || []) {
      if (!coincideCandidato(q, f.properties)) continue;
      const [lon, lat] = f.geometry.coordinates;
      if (enDonostia(lat, lon)) {
        return {
          lat: Number(lat.toFixed(6)),
          lon: Number(lon.toFixed(6)),
          fuente: "Photon/OSM",
          precision: "matched-place",
        };
      }
    }
  } catch {}
  return null;
}

async function arcgis(q) {
  try {
    const url = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(q)}&f=json&maxLocations=3`;
    const r = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (!r.ok) return null;
    const data = await r.json();
    for (const c of data.candidates || []) {
      if (Number(c.score || 0) < 85 || !coincideCandidato(q, {
        ...c.attributes,
        Match_addr: c.address,
      })) continue;
      const { y: lat, x: lon } = c.location;
      if (enDonostia(lat, lon)) {
        return {
          lat: Number(lat.toFixed(6)),
          lon: Number(lon.toFixed(6)),
          fuente: "ArcGIS",
          precision: "matched-place",
        };
      }
    }
  } catch {}
  return null;
}

export async function geocodeLugar(lugar) {
  if (!lugar) return null;
  const norm = normalizar(lugar);
  if (LUGARES_AMBIGUOS.has(norm)) return null;

  // 1) Caché persistente verificada
  for (const [clave, valor] of Object.entries(lugares)) {
    if (valor?.lat && normalizar(clave) === norm) {
      return {
        lat: valor.lat,
        lon: valor.lon,
        fuente: valor.fuente || "Directorio local",
        edificio: valor.edificio || clave,
        precision: valor.precision || (valor.fuente?.includes("Ayuntamiento") ? "building" : "place"),
      };
    }
  }
  if (memoria.has(norm)) return memoria.get(norm);

  // 2) Geocodificación en vivo (OSM/Photon → Esri)
  const consultas = [...new Set([
    lugar,
    lugar.replace(/ K\.?E\.?$/i, "").replace(/^Pº /, "Paseo "),
  ])];
  for (const q of consultas) {
    let coords = await photon(`${q}, Donostia`);
    if (!coords) coords = await arcgis(`${q}, Donostia`);
    if (coords) {
      guardar(lugar, coords);
      memoria.set(norm, coords);
      return coords;
    }
  }

  memoria.set(norm, null);
  return null;
}
