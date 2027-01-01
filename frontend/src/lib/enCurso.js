const DURACION_POR_DEFECTO_MIN = 90;

export function estaEnCurso(evento, ahora = new Date()) {
  if (!evento?.fecha || !evento?.hora) return false;
  const m = String(evento.hora).match(/(\d{1,2}):(\d{2})/);
  if (!m) return false;
  const inicio = new Date(`${evento.fecha}T${m[1].padStart(2, "0")}:${m[2]}:00`);
  if (Number.isNaN(inicio.getTime())) return false;
  const fin = new Date(inicio.getTime() + DURACION_POR_DEFECTO_MIN * 60000);
  return ahora >= inicio && ahora <= fin;
}
