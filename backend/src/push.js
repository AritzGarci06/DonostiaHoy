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

export function addSubscription(sub) {
  const subs = readSubs();
  const key = sub.endpoint;
  const idx = subs.findIndex((s) => s.endpoint === key);
  if (idx >= 0) subs[idx] = sub;
  else subs.push(sub);
  writeSubs(subs);
  return subs.length;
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
