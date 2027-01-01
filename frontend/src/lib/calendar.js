function formatoICS(s) {
  return (s || "").replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
}

function horaAICS(fecha, hora) {
  const m = (hora || "").match(/(\d{2}):(\d{2})/);
  const hh = m ? m[1] : "09";
  const mm = m ? m[2] : "00";
  return `${fecha.replace(/-/g, "")}T${hh}${mm}00`;
}

function crearVEVENT(evento) {
  if (!evento.fecha) return [];
  const inicio = horaAICS(evento.fecha, evento.hora);
  const inicioDate = new Date(`${evento.fecha}T${(evento.hora || "").match(/(\d{2}):(\d{2})/)?.[0] || "09:00"}:00`);
  inicioDate.setMinutes(inicioDate.getMinutes() + 90);
  const fin = `${inicioDate.getFullYear()}${String(inicioDate.getMonth() + 1).padStart(2, "0")}${String(inicioDate.getDate()).padStart(2, "0")}T${String(inicioDate.getHours()).padStart(2, "0")}${String(inicioDate.getMinutes()).padStart(2, "0")}00`;
  const lineas = [
    "BEGIN:VEVENT",
    `UID:${evento.id}@donostiahoy`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
    `DTSTART:${inicio}`,
    `DTEND:${fin}`,
    `SUMMARY:${formatoICS(evento.titulo)}`,
    `LOCATION:${formatoICS(evento.lugar)}`,
    `DESCRIPTION:${formatoICS([evento.tipo, evento.precio, evento.enlace].filter(Boolean).join(" · "))}`,
  ];
  if (evento.enlace) lineas.push(`URL:${evento.enlace}`);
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

export async function compartirEvento(evento) {
  const enlace = urlEvento(evento?.id);
  const texto = `${evento.titulo} · ${evento.fecha} ${evento.hora} · ${evento.lugar} (${evento.precio})`;
  if (navigator.share) {
    try {
      await navigator.share({ title: evento.titulo, text: texto, url: enlace || evento.enlace });
      return true;
    } catch (e) { if (e.name === "AbortError") return false; }
  }
  try {
    await navigator.clipboard.writeText([texto, enlace, evento.enlace].filter(Boolean).join("\n"));
    return "copiado";
  } catch {
    return false;
  }
}
