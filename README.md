<p align="center">
  <img src="docs/banner.svg" alt="DonostiaHoy — Tu agenda de Donostia, a tu ritmo" width="860">
</p>

<p align="center">
  <a href="https://aritzgarci06.github.io/DonostiaHoy/"><strong>Abrir la app</strong></a>
  ·
  <img src="https://img.shields.io/badge/PWA-instalable-0E6F66" alt="PWA instalable">
  <img src="https://img.shields.io/badge/idiomas-ES%20%C2%B7%20EU%20%C2%B7%20EN-0E6F66" alt="Español, euskera e inglés">
  <img src="https://img.shields.io/badge/mapa-OpenStreetMap-0E6F66" alt="OpenStreetMap por defecto">
</p>

Agenda y noticias de Donostia / San Sebastián. Funciona sin iniciar sesión: favoritos, intereses, idioma, tema y plan del día se guardan en tu dispositivo.

## Qué incluye

- **Agenda viva** — Donostia.eus, Donostia Kultura, Kursaal, Kulturklik y Real Sociedad, sin duplicados.
- **Multiidioma real** — títulos y descripciones de las fuentes oficiales en español, euskera e inglés.
- **Cerca de ti** — filtro por radio y orden por distancia; la ubicación no sale del dispositivo.
- **Mapa** — OpenStreetMap/Leaflet por defecto, Google Maps opcional.
- **Plan del día** — ruta horaria en Google Maps, a pie o en transporte público.
- **Sin conexión** — última agenda consultada en el dispositivo, con aviso si está desactualizada.
- **Noticias de Gipuzkoa** — RSS público de El Diario Vasco, en su idioma original.
- **Personalizable** — favoritos, intereses y tema claro u oscuro, con o sin cuenta.

## Arranque local

1. Instala dependencias: `npm --prefix frontend install` y `npm --prefix backend install`.
2. Copia `frontend/.env.example` a `frontend/.env.local` (todo es opcional).
3. Arranca la API: `npm --prefix backend run dev` (puerto 3001).
4. En otra terminal, arranca la web: `npm --prefix frontend run dev` (puerto 5173).

## Configuración opcional

| Variable | Qué activa | Notas |
| --- | --- | --- |
| `VITE_API_URL` | API propia | Por defecto `/api` (proxy de Vite a `localhost:3001`) |
| `VITE_SUPABASE_URL` · `VITE_SUPABASE_ANON_KEY` | Sincronizar favoritos y preferencias | Ejecuta `supabase/schema.sql`; acceso por enlace de email y RLS por cuenta |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps | Exige activar facturación en Google Cloud; restringe la clave por referrer. Sin clave se usa OSM |
| `VAPID_PUBLIC_KEY` · `VAPID_PRIVATE_KEY` | Notificaciones Web Push | Sin ellas, el backend genera `data/vapid.json` (excluido del repositorio) |

Las suscripciones y los avisos de datos incorrectos se guardan en archivos locales; en un despliegue con disco efímero conviene sustituirlos por una base de datos.

## Fuentes

| Fuente | Contenido | Idiomas |
| --- | --- | --- |
| Donostia.eus | Agenda municipal | es · eu · en |
| Donostia Kultura | Espectáculos y entradas | es · eu · en |
| Kursaal | Agenda | es · eu · en |
| Kulturklik | Agenda cultural de Donostia / San Sebastián | es · eu · en |
| Real Sociedad (ESPN) | Partidos | — |
| El Diario Vasco | Noticias de Gipuzkoa (RSS) | es |

Tabakalera figura en el estado de fuentes, pero su web bloquea el acceso automatizado: no se muestran datos inventados. El backend cachea la agenda durante una hora, elimina duplicados y valida las coordenadas contra el directorio municipal; los lugares ambiguos no reciben un pin inventado. Más detalle en [`docs/fuentes.md`](docs/fuentes.md).

## Despliegue

- **Frontend:** GitHub Pages con `.github/workflows/deploy.yml` (`GITHUB_PAGES=true` y `VITE_API_URL` como secreto del repositorio).
- **Backend:** servicio Node en Render (Root Directory `backend`, Build `npm install`, Start `npm start`). Tras cambios en el backend, *Manual Deploy → Deploy latest commit*.

## App para Android (.apk)

El APK es una WebView de Capacitor que abre la versión publicada en GitHub Pages. **Se actualiza sola**: al hacer `push` a `main`, el Service Worker detecta el nuevo bundle y muestra «Actualizar ahora»; no hace falta recompilar ni reinstalar el APK.

Todo lo necesario para compilarlo está dentro del proyecto, en `.toolchain/` (excluido de Git): `jdk-21/`, `android-sdk/` (platform 36, build-tools 36), `ms-playwright/` y `donostiahoy-release.keystore`. En PowerShell:

```powershell
$root = (Get-Location).Path
$env:JAVA_HOME = "$root\.toolchain\jdk-21\jdk-21.0.13.1+2"
$env:ANDROID_HOME = "$root\.toolchain\android-sdk"
$env:DH_KEYSTORE_PATH = "$root\.toolchain\donostiahoy-release.keystore"
$env:DH_KEYSTORE_PASSWORD = "DonostiaHoy2027!"
$env:DH_KEY_ALIAS = "donostiahoy"
$env:DH_KEY_PASSWORD = "DonostiaHoy2027!"
npm --prefix frontend install
npm --prefix frontend run build
npm --prefix frontend exec -- cap sync android
cd frontend/android
.\gradlew.bat assembleRelease --no-daemon
```

El APK firmado sale en `frontend/android/app/build/outputs/apk/release/app-release.apk` (y una copia en la raíz del proyecto, `DonostiaHoy.apk`). Conserva `.toolchain/donostiahoy-release.keystore` y su contraseña: son necesarios para firmar futuras versiones con la misma identidad. Para regenerar los iconos: `node frontend/tools/generar-iconos.mjs`. Las notificaciones Web Push en la WebView requieren FCM (no configurado); los avisos del navegador/PWA sí funcionan.

## Stack y privacidad

React · Vite · Tailwind · Leaflet · Supabase JS · Node.js · Express · Cheerio · Web Push.

Uso sin cuenta obligatoria; «Buscar cerca de mí» pide permiso explícito y la ubicación permanece solo en memoria del dispositivo.
