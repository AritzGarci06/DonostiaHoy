# DonostiaHoy Rediseño Editorial — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir DonostiaHoy en una portada editorial coherente con noticias grandes a la izquierda / texto a la derecha (opción A, 1–2 por scroll) y un lenguaje visual propio en toda la app.

**Architecture:** Tokens base en CSS + Tailwind, shell reestructurado en `App.jsx`, componentes de portada/noticias/agenda adaptados al mismo sistema; sin tocar lógica de datos ni backend.

**Tech Stack:** React 18 + Vite 6 + Tailwind CSS (`darkMode: "class"`), Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`).

**Spec:** `docs/superpowers/specs/2027-01-01-donostiahoy-rediseno-design.md`

## Global Constraints
- Conservar fecha local, Real Sociedad, mapa OSM por defecto, ES/EU/EN, claro/oscuro y uso sin login.
- Paleta exacta: `paper #F2F3EE` / `#0B1720`, `surface #FFFFFF` / `#132531`, `ink #10242E` / `#E8F0EC`, `ria #0E6F66` / `#54C7B4`, `seafoam #CBE6DC` / `#1D3A3E`, `signal #F26430` / `#FF8859`.
- Sin mayúsculas con tracking amplio como etiqueta decorativa, sin gradientes decorativos, sin círculos con blur fijo, sin flecha decorativa en cada enlace.
- `prefers-reduced-motion` y foco visible obligatorios; las 3 traducciones deben quedar con el mismo número de claves.

## Review Focus
- Noticia sin `imagen`: la fila debe mantener altura y alineación sin hueco ni imagen rota → comprobar en `Noticias.jsx` con `<div>` de fallback.
- Móvil estrecho (320 px): la imagen izquierda no debe aplastar el texto ni desbordar → verificar `min-w-0`, `flex-1` y ancho de imagen ≤50 % en `Noticias.jsx`.
- Modo oscuro: contraste de titulares, metadata y filetes → revisar tokens dark en `index.css` y clases en `Noticias.jsx` / `Hoy.jsx`.
- Sin datos de `/api/news` o backend dormido: `Hoy` no debe romperse y `Noticias` ya devuelve `null` → verificar build y fallback en `Noticias.jsx`.
- Navegación y foco de teclado tras reestructurar `App.jsx`: `aria-current`, `aria-pressed` y `:focus-visible` intactos → revisar `App.jsx` e `index.css`.

---

### Task 1: Tokens, fuentes y base visual
**Files:**
- Modify: `frontend/index.html`, `frontend/src/index.css`, `frontend/tailwind.config.js`

- [ ] **Step 1:** En `frontend/index.html`, cargar `Bricolage Grotesque` (wght 600..800) junto a `Plus Jakarta Sans`, actualizar `theme-color` a `#0E6F66` y ajustar `og:description` para reflejar también noticias de Gipuzkoa.
- [ ] **Step 2:** En `frontend/tailwind.config.js`, extender `theme.colors` con `paper`, `surface`, `ink`, `ria`, `seafoam`, `signal` y `fontFamily.display: ["Bricolage Grotesque", ...]`, `fontFamily.sans: ["Plus Jakarta Sans", ...]`.
- [ ] **Step 3:** En `frontend/src/index.css`, aplicar tokens claros/oscuros en `:root` / `html.dark`, `font-display` para titulares, eliminar la utilidad `.glass` y convertir `.card` en superficie sobria (borde fino, sin sombra suave genérica ni hover elevado). Conservar `:focus-visible` y `prefers-reduced-motion`.
- [ ] **Step 4:** Verificar: `npm run build` en `frontend` → PASS sin errores.

### Task 2: Shell y navegación
**Files:**
- Modify: `frontend/src/App.jsx`

- [ ] **Step 1:** Eliminar los dos `div` con `blur-3xl` fijos y aplicar `bg-paper text-ink dark:bg-paper` al contenedor raíz.
- [ ] **Step 2:** Reestructurar `aside` de escritorio: marca compacta con sello tipográfico, navegación con indicador lateral `ria` en el activo en vez de botón negro redondo, y selector de idioma/filete superior. Mantener `aria-current` y el contador de favoritos.
- [ ] **Step 3:** Reestructurar cabecera móvil y barra inferior: mismo sello, filete superior, activo con texto `ria` y barra superior fina; mantener botón de tema y `safe-area-inset-bottom`.
- [ ] **Step 4:** Reestructurar cabecera de escritorio: fecha en texto normal (sin uppercase tracking), idioma y tema alineados con filetes, sin gradientes.
- [ ] **Step 5:** Verificar: `npm run build` y revisar que `aria-current`, `aria-pressed` y `donostiahoy:sw-update` siguen presentes.

### Task 3: Portada de Hoy y noticias opción A
**Files:**
- Modify: `frontend/src/components/Noticias.jsx`, `frontend/src/components/NoticiasPage.jsx`, `frontend/src/components/Hoy.jsx`, `frontend/src/locales/{es,eu,en}/translation.json` (solo si hace falta)

- [ ] **Step 1:** Reescribir `Noticias.jsx` como filas horizontales apiladas (`space-y-0` + filete inferior), cada una `flex gap-4 sm:gap-7`: imagen izquierda `w-[46%] sm:w-[44%] min-h-[230px] sm:min-h-[270px] object-cover`, texto derecho `min-w-0 flex-1` con fecha en texto normal, `h3 font-display text-xl sm:text-2xl`, resumen `line-clamp-3` y enlace «Leer más» sin flecha decorativa. Si no hay imagen, bloque `bg-seafoam` del mismo tamaño con sello tipográfico. Skeleton acorde. `showAll ? data.noticias : data.noticias.slice(0, 2)`.
- [ ] **Step 2:** En `NoticiasPage.jsx`, dar formato editorial a la cabecera (`font-display text-4xl`, sin uppercase tracking) y mantener `<Noticias showAll />`.
- [ ] **Step 3:** En `Hoy.jsx`, convertir el hero en «portada del día»: fecha y titular en `font-display`, temperatura/viento/oleaje en franja compacta con filetes en vez de caja flotante, y dos botones sobrios; eliminar gradientes y círculos decorativos.
- [ ] **Step 4:** En `Hoy.jsx`, añadir encabezado de sección para `<Noticias />` (título + enlace a `onNavigate("noticias")`) usando claves nuevas `hoy.noticiasTitulo` y `hoy.verNoticias` añadidas en ES/EU/EN, y mantener `<Noticias />` antes de los eventos del día.
- [ ] **Step 5:** Verificar: `npm run build`; validar JSON de las 3 traducciones con el mismo número de claves; comprobar que `Noticias.jsx` usa `slice(0, 2)` y que la imagen es ≥230 px de alto.

### Task 4: Coherencia en agenda, mapa, favoritos y ajustes
**Files:**
- Modify: `frontend/src/components/EventoCard.jsx`, `frontend/src/components/Eventos.jsx`, `frontend/src/components/EventoDetalle.jsx`, `frontend/src/components/Mapa.jsx`, `frontend/src/components/Favoritos.jsx`, `frontend/src/components/Ajustes.jsx`

- [ ] **Step 1:** `EventoCard.jsx`: fila editorial con bloque de fecha a la izquierda (día + mes corto), `font-display` en el título, recinto y etiqueta `signal` solo para gratis/Real Sociedad; quitar elevación al hover.
- [ ] **Step 2:** `Eventos.jsx`, `Favoritos.jsx`, `Ajustes.jsx`, `Mapa.jsx`: sustituir encabezados uppercase tracking por títulos `font-display`, filetes y espaciado coherente; mantener todos los controles y textos existentes.
- [ ] **Step 3:** `EventoDetalle.jsx`: mismo sistema (título `font-display`, bloque de fecha, filetes) sin cambiar botones, favoritos, plan ni avisos de ubicación.
- [ ] **Step 4:** Verificar: `npm run build` y `grep` de que no quedan `tracking-[.17em]` ni `bg-gradient-to-br` en `frontend/src`.

### Task 5: Verificación final y publicación
**Files:**
- Repo `DonostiaHoy` (rama `main`)

- [ ] **Step 1:** Ejecutar `npm run build` en `frontend` y `node --check` en los archivos modificados del backend si hubo cambios (ninguno previstos).
- [ ] **Step 2:** Comprobar `http://localhost:3001/api/news` y `/api/weather` en local; si `https://donostiahoy.onrender.com/api/news` sigue 404, recordar al usuario el redeploy manual de Render.
- [ ] **Step 3:** Revisar `git diff --stat` y `git status --short`; hacer commit de los cambios del rediseño y `git push origin main`.
- [ ] **Step 4:** Confirmar que GitHub Pages (`https://aritzgarci06.github.io/DonostiaHoy/`) reconstruye con el push; informar al usuario del resultado y del paso de Render si aplica.
