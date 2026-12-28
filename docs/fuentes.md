# Fuentes de datos para DonostiaHoy

## Agenda cultural
- Donostia.eus: https://www.donostia.eus/es/agenda
- Kursaal: https://www.kursaal.eus/es/agenda
- Tabakalera: https://www.tabakalera.eus/es/agenda
- San Telmo Museoa: https://www.santelmomuseoa.eus/es/agenda

## Meteorología
- Open-Meteo: https://api.open-meteo.com/v1/forecast?latitude=43.3183&longitude=-2.0080&hourly=temperature_2m,precipitation,wind_speed_10m&timezone=Europe/Madrid

## Mareas / Oleaje
- Puertos del Estado: https://www.puertos.es/es-es/oceanografia/Paginas/portus.aspx
- Euskalmet: https://www.euskalmet.euskadi.eus/

## Notas
- Las fuentes de agenda no tienen API JSON pública → se hará scraping o se usarán feeds RSS si existen.
- Open-Meteo es gratis y sin API key.
- El backend cacheará los datos (TTL 1h para eventos, 30min para tiempo).
