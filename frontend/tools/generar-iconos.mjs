import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(FRONTEND, "..");
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(ROOT, ".toolchain", "ms-playwright");
const require = createRequire(path.join(FRONTEND, "package.json"));
const { chromium } = require("@playwright/test");

const RES = path.join(FRONTEND, "android", "app", "src", "main", "res");
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" fill="#0E6F66"/>
  <circle cx="256" cy="200" r="76" fill="#F26430"/>
  <path d="M0 330 Q 128 278 256 330 T 512 330 L 512 512 L 0 512 Z" fill="#CBE6DC"/>
  <path d="M0 390 Q 128 338 256 390 T 512 390 L 512 512 L 0 512 Z" fill="#F2F3EE"/>
  <path d="M168 438 Q 256 408 344 438" fill="none" stroke="#0E6F66" stroke-width="14" stroke-linecap="round"/>
</svg>`;
const SPLASH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 1280" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
  <rect width="720" height="1280" fill="#0E6F66"/>
  <g transform="translate(248 450) scale(0.5)">${ICON_SVG.replace(/<svg[^>]*>|<\/svg>/g, "")}</g>
  <text x="360" y="830" text-anchor="middle" font-family="sans-serif" font-size="62" font-weight="800" fill="#F2F3EE" letter-spacing="-1">DonostiaHoy</text>
  <text x="360" y="884" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#CBE6DC">Qué hay hoy en Donostia</text>
</svg>`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
async function render(svg, w, h, file, circular = false) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;overflow:hidden;${circular ? "border-radius:50%;" : ""}">${svg}</body></html>`);
  await page.screenshot({ path: file, omitBackground: circular });
}

const densidades = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, size] of Object.entries(densidades)) {
  const dir = path.join(RES, `mipmap-${d}`);
  await render(ICON_SVG, size, size, path.join(dir, "ic_launcher.png"));
  await render(ICON_SVG, size, size, path.join(dir, "ic_launcher_round.png"), true);
  await render(ICON_SVG, Math.round(size * 1.5), Math.round(size * 1.5), path.join(dir, "ic_launcher_foreground.png"), true);
}

const splashes = {
  "drawable-port-mdpi": [320, 480], "drawable-land-mdpi": [480, 320],
  "drawable-port-hdpi": [480, 800], "drawable-land-hdpi": [800, 480],
  "drawable-port-xhdpi": [720, 1280], "drawable-land-xhdpi": [1280, 720],
  "drawable-port-xxhdpi": [960, 1600], "drawable-land-xxhdpi": [1600, 960],
  "drawable-port-xxxhdpi": [1280, 1920], "drawable-land-xxxhdpi": [1920, 1280],
  "drawable": [480, 800],
};
for (const [dir, [w, h]] of Object.entries(splashes)) {
  await render(SPLASH_SVG, w, h, path.join(RES, dir, "splash.png"));
}

const bg = `<color name="ic_launcher_background">#0E6F66</color>`;
for (const f of ["values/ic_launcher_background.xml", "drawable/ic_launcher_background.xml"]) {
  fs.writeFileSync(path.join(RES, f), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    ${bg}\n</resources>\n`);
}
await browser.close();
console.log("iconos y splash generados");
