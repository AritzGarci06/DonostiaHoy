function formatoICS(s) {
  return (s || "").replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
}

const DURACION_MIN = 90;

function fechaLocalICS(fecha) {
  return [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, "0"),
    String(fecha.getDate()).padStart(2, "0"),
  ].join("")
    + `T${String(fecha.getHours()).padStart(2, "0")}${String(fecha.getMinutes()).padStart(2, "0")}00`;
}

function momentoEvento(evento) {
  const m = String(evento.hora || "").match(/(\d{1,2}):(\d{2})/);
  const hh = m ? m[1].padStart(2, "0") : "09";
  const mm = m ? m[2] : "00";
  const inicio = new Date(`${evento.fecha}T${hh}:${mm}:00`);
  const fin = new Date(inicio.getTime() + DURACION_MIN * 60000);
  return { inicio, fin };
}

export function googleCalendarUrl(evento) {
  if (!evento?.fecha) return "";
  const { inicio, fin } = momentoEvento(evento);
  if (Number.isNaN(inicio.getTime())) return "";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: evento.titulo || "",
    dates: `${fechaLocalICS(inicio)}/${fechaLocalICS(fin)}`,
    ctz: "Europe/Madrid",
    details: [evento.descripcion, evento.precio, evento.enlace].filter(Boolean).join("\n").slice(0, 1500),
    location: [evento.lugar, evento.recinto].filter(Boolean).join(" · "),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function crearVEVENT(evento) {
  if (!evento.fecha) return [];
  const { inicio, fin } = momentoEvento(evento);
  if (Number.isNaN(inicio.getTime())) return [];
  const lineas = [
    "BEGIN:VEVENT",
    `UID:${evento.id}@donostiahoy`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
    `DTSTART:${fechaLocalICS(inicio)}`,
    `DTEND:${fechaLocalICS(fin)}`,
    `SUMMARY:${formatoICS(evento.titulo)}`,
    `LOCATION:${formatoICS(evento.lugar)}`,
    `DESCRIPTION:${formatoICS([evento.tipo, evento.precio, evento.enlace].filter(Boolean).join(" · "))}`,
  ];
  if (evento.enlace) lineas.push(`URL:${evento.enlace}`);
  lineas.push("BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT60M", "DESCRIPTION:Recordatorio", "END:VALARM");
  lineas.push("END:VEVENT");
  return lineas;
}

export function descargarAgendaICS(eventos, nombre = "DonostiaHoy-agenda") {
  const vevents = (eventos || []).flatMap(crearVEVENT);
  if (!vevents.length) return;
  const contenido = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DonostiaHoy//ES",
    ...vevents,
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([contenido], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${nombre.replace(/[^a-z0-9-_]/gi, "_").slice(0, 50)}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function descargarICS(evento) {
  if (!evento) return;
  descargarAgendaICS([evento], evento.titulo || "DonostiaHoy-evento");
}

export function urlEvento(id) {
  if (!id || typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.hash = "";
  url.searchParams.set("evento", String(id));
  return url.toString();
}

export function urlTarjetaEvento(id) {
  if (!id) return "";
  const base = (import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "");
  if (!/^https?:\/\//i.test(base)) return urlEvento(id);
  return `${base}/og?evento=${encodeURIComponent(String(id))}`;
}

export async function compartirEvento(evento) {
  const enlace = urlEvento(evento?.id);
  const tarjeta = urlTarjetaEvento(evento?.id);
  const texto = `${evento.titulo} · ${evento.fecha} ${evento.hora} · ${evento.lugar} (${evento.precio})`;
  if (navigator.share) {
    try {
      await navigator.share({ title: evento.titulo, text: texto, url: tarjeta || enlace || evento.enlace });
      return true;
    } catch (e) { if (e.name === "AbortError") return false; }
  }
  try {
    await navigator.clipboard.writeText([texto, tarjeta || enlace, evento.enlace].filter(Boolean).join("\n"));
    return "copiado";
  } catch {
    return false;
  }
}
