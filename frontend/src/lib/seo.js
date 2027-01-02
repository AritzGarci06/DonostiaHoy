import { urlEvento } from "./calendar.js";

let respaldo = null;

function meta(selector, crear = false) {
  let elemento = document.head.querySelector(selector);
  if (!elemento && crear) {
    elemento = document.createElement("meta");
    const atributo = selector.includes("property=") ? "property" : "name";
    elemento.setAttribute(atributo, selector.match(/(?:property|name)="([^"]+)"/)[1]);
    document.head.appendChild(elemento);
  }
  return elemento;
}

function guardarRespaldo() {
  if (respaldo) return;
  respaldo = {
    title: document.title,
    description: meta('meta[name="description"]')?.getAttribute("content") || "",
    ogTitle: meta('meta[property="og:title"]')?.getAttribute("content") || "",
    ogDescription: meta('meta[property="og:description"]')?.getAttribute("content") || "",
    ogImage: meta('meta[property="og:image"]')?.getAttribute("content") || null,
    ogUrl: meta('meta[property="og:url"]')?.getAttribute("content") || null,
    twitterCard: meta('meta[name="twitter:card"]')?.getAttribute("content") || "",
    twitterImage: meta('meta[name="twitter:image"]')?.getAttribute("content") || null,
  };
}

export function aplicarSeoEvento(evento) {
  if (typeof document === "undefined" || !evento) return;
  guardarRespaldo();
  const titulo = `${evento.titulo} · DonostiaHoy`;
  const descripcion = (evento.descripcion || `${evento.lugar || "Donostia"} · ${evento.fecha || ""} ${evento.hora || ""}`).slice(0, 200);
  const imagen = evento.imagen && /^https?:\/\//i.test(evento.imagen) ? evento.imagen : "";
  document.title = titulo;
  meta('meta[name="description"]')?.setAttribute("content", descripcion);
  meta('meta[property="og:title"]')?.setAttribute("content", titulo);
  meta('meta[property="og:description"]')?.setAttribute("content", descripcion);
  meta('meta[property="og:url"]', true).setAttribute("content", urlEvento(evento.id));
  meta('meta[name="twitter:card"]', true).setAttribute("content", imagen ? "summary_large_image" : "summary");
  meta('meta[name="twitter:title"]', true).setAttribute("content", titulo);
  meta('meta[name="twitter:description"]', true).setAttribute("content", descripcion);
  if (imagen) {
    meta('meta[property="og:image"]', true).setAttribute("content", imagen);
    meta('meta[name="twitter:image"]', true).setAttribute("content", imagen);
  }
}

export function restaurarSeo() {
  if (typeof document === "undefined" || !respaldo) return;
  document.title = respaldo.title;
  const asignar = (selector, valor) => {
    const elemento = meta(selector);
    if (!elemento) return;
    if (valor == null) elemento.remove();
    else elemento.setAttribute("content", valor);
  };
  asignar('meta[name="description"]', respaldo.description);
  asignar('meta[property="og:title"]', respaldo.ogTitle);
  asignar('meta[property="og:description"]', respaldo.ogDescription);
  asignar('meta[property="og:image"]', respaldo.ogImage);
  asignar('meta[property="og:url"]', respaldo.ogUrl);
  asignar('meta[name="twitter:card"]', respaldo.twitterCard);
  asignar('meta[name="twitter:image"]', respaldo.twitterImage);
  meta('meta[name="twitter:title"]')?.remove();
  meta('meta[name="twitter:description"]')?.remove();
  respaldo = null;
}
