export function distanciaKm(origen, destino) {
  if (!origen || !destino) return null;
  const lat1 = Number(origen.lat);
  const lon1 = Number(origen.lon);
  const lat2 = Number(destino.lat);
  const lon2 = Number(destino.lon);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return null;

  const rad = (grados) => (grados * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function rutaGoogleMaps(eventos, modo = "walking") {
  const paradas = eventos
    .filter((evento) => Number.isFinite(Number(evento.coords?.lat)) && Number.isFinite(Number(evento.coords?.lon)))
    .map((evento) => `${evento.coords.lat},${evento.coords.lon}`);
  if (paradas.length < 2) return null;

  const params = new URLSearchParams({
    api: "1",
    origin: paradas[0],
    destination: paradas.at(-1),
    travelmode: modo,
  });
  if (paradas.length > 2) params.set("waypoints", paradas.slice(1, -1).join("|"));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
