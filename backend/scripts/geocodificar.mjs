import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const proj4 = require("proj4");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, "../data/lugares.json");

const UTM = "+proj=utm +zone=30 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs";
const enDonostia = (lat, lon) => lat > 43.27 && lat < 43.36 && lon > -2.06 && lon < -1.90;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// Alias: nombre en la agenda → nombre del equipamiento en datos del Ayuntamiento (o null = usar OSM)
const ALIAS_MUNICIPALES = {
  "Aiete K.E": "AIETE KULTUR ETXEA",
  "Egia K.E": "GAZTESZENA-EGIA KULTUR ETXEA",
  "Ernest Lluch K.E": "ERNEST LLUCH",
  "Etxarriene": "ETXARRIENE",
  "Frontón de Ibaeta": null,
  "Fundación Cristina Enea": "CRISTINA ENEA",
  "Kursaal": "KURSAAL",
  "Kursaal - Salas polivalentes": "KURSAAL",
  "Kutxa Fundazioa Artegunea": "KURSAAL",
  "Kutxa Fundazioa Kubo": "KURSAAL",
  "Lugaritz K.E.": "LUGARITZ",
  "Museo San Telmo": "SAN TELMO MUSEOA",
  "Musikene": "MUSIKENE",
  "Reale Arena": "ANOETAKO UDAL ESTADIOA",
  "Tabakalera": "TABAKALERA",
  "Teatro Principal": "ANTZOKI ZAHARRA",
  "Tomasene K.E.": "TOMASENE",
  "Victoria Eugenia": "VICTORIA EUGENIA ANTZOKIA",
  "Altxerri": null,
  "Centro": null,
  "Centro de interpretación de Ulia": null,
  "Cines Príncipe": null,
  "Dabadaba": null,
  "Doka": null,
  "La Cripta": null,
  "Mogambo": null,
  "Plaza Easo": null,
  "Pº Urumea + Ramon Labayen": null,
};

// Coordenadas verificadas de locales privados / ubicaciones puntuales (OSM)
const LOCALES = {
  "Altxerri": { lat: 43.323113, lon: -1.981756 },
  "Cines Príncipe": { lat: 43.325264, lon: -1.98417 },
  "Dabadaba": { lat: 43.315461, lon: -1.976202 },
  "Doka": { lat: 43.312599, lon: -2.001506 },
  "Mogambo": { lat: 43.32435, lon: -1.93781 },
  "La Cripta": { lat: 43.3201, lon: -1.9864 },
  "Frontón de Ibaeta": { lat: 43.3035, lon: -2.0110 },
  "Plaza Easo": { lat: 43.314392, lon: -1.982499 },
  "Pº Urumea + Ramon Labayen": { lat: 43.3216, lon: -1.9852 },
  "Centro": { lat: 43.3197, lon: -1.9817 },
  "Centro de interpretación de Ulia": { lat: 43.3275, lon: -1.9605 },
};

async function cargarEquipamientos() {
  const capas = [0, 3, 4, 6, 7, 8];
  const todos = [];
  for (const id of capas) {
    try {
      const url = `https://www.donostia.eus/geozerbitzuak/rest/services/ext/SERVICIOS_CIUDADANO/MapServer/${id}/query?where=1%3D1&outFields=NomEdifi,X_etrs89,Y_etrs89&f=json`;
      const r = await fetch(url);
      const data = await r.json();
      for (const f of data.features || []) {
        const a = f.attributes || {};
        if (!a.NomEdifi || !a.X_etrs89 || !a.Y_etrs89) continue;
        try {
          const [lon, lat] = proj4(UTM, "WGS84", [a.X_etrs89, a.Y_etrs89]);
          if (enDonostia(lat, lon)) {
            todos.push({ nombre: a.NomEdifi, lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)), capa: id });
          }
        } catch {}
      }
    } catch (e) {
      console.error("Error capa", id, e.message);
    }
  }
  return todos;
}

function norm(s) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

const equipamientos = await cargarEquipamientos();
console.log(`Equipamientos municipales cargados: ${equipamientos.length}`);

const lugares = {};
let porAyto = 0, porLocal = 0, sin = 0;

for (const nombre of Object.keys(JSON.parse(fs.readFileSync(OUT, "utf8")))) {
  const alias = ALIAS_MUNICIPALES[nombre];
  let found = null;

  if (alias) {
    const a = norm(alias);
    // coincidencia exacta primero, luego parcial
    found = equipamientos.find((e) => norm(e.nombre) === a)
      || (a.length >= 4 && equipamientos.find((e) => {
        const n = norm(e.nombre);
        return n.length >= 4 && (n.includes(a) || a.includes(n));
      }));
    if (found) {
      found = { lat: found.lat, lon: found.lon, fuente: "Ayuntamiento de Donostia", edificio: found.nombre };
      porAyto++;
    }
  }
  if (!found && LOCALES[nombre]) {
    found = { ...LOCALES[nombre], fuente: "OSM" };
    porLocal++;
  }
  if (!found) sin++;

  lugares[nombre] = found;
  console.log(`${nombre} => ${found ? `${found.lat}, ${found.lon} [${found.fuente}${found.edificio ? ": " + found.edificio : ""}]` : "(sin coords)"}`);
}

fs.writeFileSync(OUT, JSON.stringify(lugares, null, 2));
console.log(`\nAyuntamiento: ${porAyto} | OSM: ${porLocal} | Sin coords: ${sin}`);
