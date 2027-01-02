const DURACION_POR_DEFECTO_MIN = 90;

function ventanaEvento(evento) {
  if (!evento?.fecha || !evento?.hora) return null;
  const m = String(evento.hora).match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const inicio = new Date(`${evento.fecha}T${m[1].padStart(2, "0")}:${m[2]}:00`);
  if (Number.isNaN(inicio.getTime())) return null;
  return { inicio, fin: new Date(inicio.getTime() + DURACION_POR_DEFECTO_MIN * 60000) };
}

export function estaEnCurso(evento, ahora = new Date()) {
  const ventana = ventanaEvento(evento);
  return ventana ? ahora >= ventana.inicio && ahora <= ventana.fin : false;
}

export function minutosRestantes(evento, ahora = new Date()) {
  const ventana = ventanaEvento(evento);
  if (!ventana || ahora < ventana.inicio || ahora > ventana.fin) return null;
  return Math.max(1, Math.ceil((ventana.fin - ahora) / 60000));
}
