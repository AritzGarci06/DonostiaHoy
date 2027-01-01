import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const webpush = require("web-push");
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../../data");
const VAPID_FILE = path.join(DATA_DIR, "vapid.json");
const Subs_FILE = path.join(DATA_DIR, "subscriptions.json");
const AVISOS_FILE = path.join(DATA_DIR, "avisos-enviados.json");

fs.mkdirSync(DATA_DIR, { recursive: true });

function ensureVapid() {
  if (fs.existsSync(VAPID_FILE)) {
    return JSON.parse(fs.readFileSync(VAPID_FILE, "utf8"));
  }
  const keys = webpush.generateVAPIDKeys();
  fs.writeFileSync(VAPID_FILE, JSON.stringify(keys, null, 2));
  return keys;
}

const vapid = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  ? { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY }
  : ensureVapid();
webpush.setVapidDetails("mailto:donostiahoy@example.com", vapid.publicKey, vapid.privateKey);

export const publicKey = vapid.publicKey;

function readSubs() {
  if (!fs.existsSync(Subs_FILE)) return [];
  try { return JSON.parse(fs.readFileSync(Subs_FILE, "utf8")); } catch { return []; }
}

function writeSubs(subs) {
  fs.writeFileSync(Subs_FILE, JSON.stringify(subs, null, 2));
}

export function addSubscription(sub, lang = "es", favoritos = []) {
  const subs = readSubs();
  const key = sub.endpoint;
  const anterior = subs.find((s) => s.endpoint === key);
  const entrada = {
    ...sub,
    lang: ["es", "eu", "en"].includes(lang) ? lang : anterior?.lang || "es",
    favoritos: Array.isArray(favoritos) ? favoritos.map(String).slice(0, 200) : anterior?.favoritos || [],
  };
  const idx = subs.findIndex((s) => s.endpoint === key);
  if (idx >= 0) subs[idx] = entrada;
  else subs.push(entrada);
  writeSubs(subs);
  return subs.length;
}

export function setFavoritos(endpoint, ids, lang) {
  const subs = readSubs();
  const idx = subs.findIndex((s) => s.endpoint === endpoint);
  if (idx < 0) return false;
  subs[idx].favoritos = Array.isArray(ids) ? ids.map(String).slice(0, 200) : [];
  if (["es", "eu", "en"].includes(lang)) subs[idx].lang = lang;
  writeSubs(subs);
  return true;
}

export function removeSubscription(endpoint) {
  const subs = readSubs().filter((s) => s.endpoint !== endpoint);
  writeSubs(subs);
  return subs.length;
}

export function countSubscriptions() {
  return readSubs().length;
}

export async function enviarResumen(payload) {
  const subs = readSubs();
  if (subs.length === 0) return { enviados: 0 };
  const body = JSON.stringify(payload);
  const results = await Promise.allSettled(
    subs.map((sub) => webpush.sendNotification(sub, body))
  );
  let enviados = 0;
  const activos = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      enviados++;
      activos.push(subs[i]);
    } else if (r.reason?.statusCode === 404 || r.reason?.statusCode === 410) {
      // suscripción expirada → eliminar
    } else {
      activos.push(subs[i]);
    }
  });
  writeSubs(activos);
  return { enviados, total: subs.length };
}

const TEXTOS_AVISO = {
  es: { "24h": (t) => `Mañana: ${t}`, "1h": (t) => `En una hora: ${t}` },
  eu: { "24h": (t) => `Bihar: ${t}`, "1h": (t) => `Ordu batean: ${t}` },
  en: { "24h": (t) => `Tomorrow: ${t}`, "1h": (t) => `In one hour: ${t}` },
};

function momentoEvento(evento) {
  if (!evento?.fecha || !evento?.hora) return null;
  const m = String(evento.hora).match(/(\d{1,2}):(\d{2})/);
  if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(evento.fecha)) return null;
  const mes = Number(evento.fecha.slice(5, 7));
  const tz = mes >= 4 && mes <= 10 ? "+02:00" : "+01:00";
  const fecha = new Date(`${evento.fecha}T${m[1].padStart(2, "0")}:${m[2]}:00${tz}`);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

function readAvisos() {
  if (!fs.existsSync(AVISOS_FILE)) return [];
  try { return JSON.parse(fs.readFileSync(AVISOS_FILE, "utf8")); } catch { return []; }
}

export async function enviarAvisosFavoritos(eventos, ahora = new Date()) {
  const subs = readSubs();
  if (!subs.length || !eventos?.length) return { enviados: 0 };
  const porId = new Map(eventos.map((e) => [String(e.id), e]));
  const enviadosAvisos = new Set(readAvisos());
  const tareas = [];

  for (const sub of subs) {
    const lang = TEXTOS_AVISO[sub.lang] ? sub.lang : "es";
    for (const id of sub.favoritos || []) {
      const evento = porId.get(String(id));
      const inicio = momentoEvento(evento);
      if (!inicio) continue;
      const minutos = (inicio.getTime() - ahora.getTime()) / 60000;
      const tipo = minutos >= 1380 && minutos <= 1500 ? "24h"
        : minutos >= 30 && minutos <= 90 ? "1h" : null;
      if (!tipo) continue;
      const clave = `${sub.endpoint}#${evento.id}#${tipo}`;
      if (enviadosAvisos.has(clave)) continue;
      const payload = JSON.stringify({
        title: "🌅 DonostiaHoy",
        body: TEXTOS_AVISO[lang][tipo](evento.titulo),
        url: `?evento=${encodeURIComponent(evento.id)}`,
        tag: `favorito-${evento.id}-${tipo}`,
      });
      tareas.push({ sub, clave, payload });
    }
  }
  if (!tareas.length) return { enviados: 0 };

  const results = await Promise.allSettled(tareas.map((t) => webpush.sendNotification(t.sub, t.payload)));
  let enviados = 0;
  const expirados = new Set();
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      enviados++;
      enviadosAvisos.add(tareas[i].clave);
    } else if (r.reason?.statusCode === 404 || r.reason?.statusCode === 410) {
      expirados.add(tareas[i].sub.endpoint);
    }
  });
  if (enviados) {
    fs.writeFileSync(AVISOS_FILE, JSON.stringify([...enviadosAvisos].slice(-2000), null, 2));
  }
  if (expirados.size) writeSubs(readSubs().filter((s) => !expirados.has(s.endpoint)));
  return { enviados, total: tareas.length };
}
