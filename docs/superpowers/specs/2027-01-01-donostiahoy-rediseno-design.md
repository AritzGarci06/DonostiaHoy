# DonostiaHoy — Rediseño visual integral

## Intento
Hacer de DonostiaHoy una portada editorial de la ciudad, no una colección de tarjetas genéricas. El usuario eligió la **opción A**: noticias a todo el ancho con imagen grande a la izquierda y texto a la derecha, 1–2 por scroll, y pidió reestructurar toda la web en general.

## Objetivos
- Noticias con imagen izquierda grande (≈45–50 % del ancho, 240–280 px de alto) y texto a la derecha; 2 por pantalla en `Hoy`, todas en la pestaña `Noticias`.
- Un solo lenguaje visual en toda la app: cabecera, navegación, portada de Hoy, agenda, mapa, favoritos y ajustes.
- Identidad reconocible de Donostia (ría, costa, cartelería), sin parecer plantilla.

## No objetivos / anti-objetivos
- No cambiar datos, fuentes, geocodificación, fecha local ES/EU/EN, eventos de la Real Sociedad ni autenticación opcional.
- No exigir clave ni facturación de Google Maps: OSM/Leaflet sigue por defecto.
- No meter tarjetas idénticas con sombra suave, gradientes decorativos, mayúsculas con tracking amplio ni flechas decorativas en todos los enlaces.
- No añadir .apk ni nativo; sigue siendo PWA instalable.

## Restricciones
- React + Vite + Tailwind (darkMode: `class`), ES/EU/EN en `frontend/src/locales/*/translation.json`.
- Rendimiento móvil y `prefers-reduced-motion`; foco de teclado visible.
- Fuentes externas: RSS de El Diario Vasco, Open-Meteo, agendas municipales; backend en Render Free puede tardar en despertar.

## Enfoques considerados
- **A — Dos portadas apiladas (elegido):** cada noticia ocupa casi todo el ancho, imagen izquierda grande y texto derecho; dos filas por scroll también en móvil. Evita que la imagen se encoja en columnas estrechas y respeta «imagen izquierda / texto derecha».
- **B — Dos columnas editoriales (descartado):** misma repartición pero en grid de 2; en móvil la imagen vuelve a quedar estrecha y se acerca al problema actual.
- **C — Hero vertical con título superpuesto (ya rechazado por el usuario en iteraciones anteriores):** no se repite.

## Sistema de diseño

### Color (tokens)
| Nombre | Claro | Oscuro | Uso |
|---|---|---|---|
| `paper` | `#F2F3EE` | `#0B1720` | Fondo general |
| `surface` | `#FFFFFF` | `#132531` | Superficies y paneles |
| `ink` | `#10242E` | `#E8F0EC` | Texto principal y cabeceras |
| `ria` | `#0E6F66` | `#54C7B4` | Acento estructural (activos, enlaces) |
| `seafoam` | `#CBE6DC` | `#1D3A3E` | Rellenos suaves y divisores |
| `signal` | `#F26430` | `#FF8859` | Un solo acento de atención (gratis, en vivo, día activo) |

El naranja deja de ser el color dominante de toda la chrome; el azul ría / verde costa da la personalidad y el naranja señala solo lo importante.

### Tipografía
- **Titulares y portada:** `Bricolage Grotesque` (Google Fonts), pesos 600–800, interlineado ajustado.
- **Cuerpo e interfaz:** `Plus Jakarta Sans` (ya cargada), pesos 400–700.
- Escala: portada 2.75–4rem, titular de noticia 1.4–2rem, sección 1.2–1.4rem, cuerpo 0.9–0.95rem, metadata 0.75rem. Sin `uppercase tracking-[.17em]` como etiqueta decorativa sobre cada bloque.

### Layout
- **Shell:** barra lateral izquierda serena en escritorio (marca + navegación con indicador lateral en lugar de píldora negra), barra inferior en móvil con línea superior y estado activo sobrio. Se eliminan los dos círculos con blur fijo del fondo.
- **Hoy:** «La portada del día» como único elemento memorable: fecha y titular grandes, temperatura/viento/oleaje en una franja compacta separada por filetes, y dos accesos claros a agenda y mapa. Debajo, selector de día y módulos con jerarquía editorial (filetes y espaciado, no cajas repetidas).
- **Noticias en Hoy:** encabezado de sección con enlace a la pestaña `Noticias`, y `<Noticias />` con 2 filas horizontales apiladas (opción A).
- **Pestaña Noticias:** cabecera editorial y todas las noticias con el mismo formato de fila; sin eventos mezclados.
- **Agenda / Eventos y fichas:** filas editoriales con bloque de fecha a la izquierda (día + mes), título, recinto y estado; menos bordes redondeados y sombras, más alineación y aire.
- **Mapa / Favoritos / Ajustes:** mismos tokens, divisores finos y controles coherentes.

### Principios
1. Un elemento memorable por vista; todo lo demás callado y disciplinado.
2. La estructura transmite información: filetes, bloques de fecha y agrupación espacial en vez de decoración.
3. Imágenes grandes y legibles en noticias; 1–2 por scroll.
4. Modo claro y oscuro igualmente cuidados, contraste suficiente y foco visible.
5. Movimiento solo en respuesta a una acción del usuario; respetar `prefers-reduced-motion`.

## Archivos a tocar
- `frontend/index.html`, `frontend/src/index.css`, `frontend/tailwind.config.js` (fuentes y tokens base).
- `frontend/src/App.jsx` (shell, navegación, fondos).
- `frontend/src/components/Noticias.jsx`, `NoticiasPage.jsx`, `Hoy.jsx` (portada y noticias A).
- `frontend/src/components/EventoCard.jsx`, `EventoDetalle.jsx`, `Eventos.jsx`, `Mapa.jsx`, `Favoritos.jsx`, `Ajustes.jsx` (coherencia visual sin cambiar lógica).
- `frontend/src/locales/{es,eu,en}/translation.json` solo si hace falta texto nuevo, manteniendo las tres claves alineadas.

## Verificación
- `npm run build` en `frontend` sin errores.
- Comprobar que las 3 traducciones siguen siendo JSON válido con el mismo número de claves.
- Revisar visualmente con captura si el navegador integrado está disponible; si no, verificar clases/HTML y build.
- Confirmar `/api/news` y `/api/weather` en local y recordar redesplegar Render si el backend sigue desactualizado.
- Commit y push a `main`; GitHub Pages despliega automáticamente.
