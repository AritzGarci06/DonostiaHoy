# DonostiaHoy 🌅

Agenda personalizable de eventos de Donostia / San Sebastián. Se puede usar como invitado; favoritos, tema, idioma, intereses y plan diario se guardan en el dispositivo.

## Desarrollo local

1. Instala dependencias en `frontend/` y `backend/` con `npm install`.
2. Copia `frontend/.env.example` a `frontend/.env.local`.
3. Arranca la API con `cd backend && npm run dev`.
4. En otra terminal, arranca Vite con `cd frontend && npm run dev`.

Sin credenciales opcionales, la app sigue funcionando con favoritos locales y OpenStreetMap.

## Funciones de agenda

- En **Eventos**, «Buscar cerca de mí» solicita permiso explícito del navegador; permite filtrar por radio y ordenar por distancia. La ubicación no se envía al backend ni se guarda.
- Los eventos infantiles se filtran usando la categoría publicada por la fuente. La ficha solo muestra accesibilidad cuando la fuente la proporciona; la falta de información no se interpreta como falta de acceso.
- Se puede pedir una comprobación manual de la agenda. Los eventos guardados que ya no aparecen se señalan para verificar en su fuente; esto no se presenta como confirmación de cancelación.
- El plan del día permite abrir en Google Maps las paradas con coordenadas, por orden horario, a pie o en transporte público. Google Maps calcula los tiempos; DonostiaHoy no estima trayectos.
- La última agenda consultada se guarda en el dispositivo para poder verla sin conexión. Se indica que los datos guardados podrían estar desactualizados.

## Servicios opcionales

### Sincronización de cuenta con Supabase

- Crea un proyecto Supabase y ejecuta `supabase/schema.sql` en SQL Editor.
- Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `frontend/.env.local`.
- Habilita autenticación por email/enlace y configura la URL de redirección de desarrollo y producción en Supabase.
- La app combina los favoritos de invitado con los de la cuenta al iniciar sesión. Las tablas tienen RLS para que cada cuenta solo pueda leer y modificar sus filas.

### Google Maps

- Habilita Google Maps JavaScript API y facturación en Google Cloud.
- Configura `VITE_GOOGLE_MAPS_API_KEY` en `frontend/.env.local`.
- Restringe la clave por HTTP referrer a los dominios de la app y limita las APIs habilitadas. La clave del navegador es pública por diseño; nunca uses una clave de servidor aquí.
- Si no hay clave o Google Maps no carga, el mapa cambia a OpenStreetMap/Leaflet.

Para desplegar la API en otro host, cambia `VITE_API_URL`. Los reportes de información incorrecta se guardan en `backend/data/correcciones.json`; en despliegues con disco efímero conviene sustituir este almacenamiento por una base de datos.

## Agenda y fuentes

- Donostia.eus
- Donostia Kultura
- Kursaal
- Kulturklik (solo resultados identificados como Donostia/San Sebastián)
- Real Sociedad (ESPN)
- Tabakalera está identificada en el estado de fuentes, pero su web bloquea actualmente el acceso automatizado; no se muestran datos inventados.

El backend cachea la agenda durante una hora, conserva los enlaces de origen y elimina duplicados por título, fecha, recinto y hora cuando esos datos están disponibles.

## Stack

- Frontend: React, Vite, Tailwind, Leaflet y Supabase JS.
- Backend: Node.js, Express y Cheerio.
- Notificaciones: Web Push.
