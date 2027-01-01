const CAMPOS_TRADUCIBLES = [
  "titulo", "descripcion", "tipo", "precio", "hora", "lugar", "recinto", "barrio", "gratis",
];

// Aplica la traducción oficial de la fuente al evento, con respaldo al español.
export function eventoEnIdioma(evento, idioma) {
  if (!evento) return evento;
  const codigo = String(idioma || "es").split("-")[0].toLowerCase();
  if (codigo === "es") return evento;
  const traduccion = evento.traducciones?.[codigo];
  if (!traduccion) return evento;
  const resultado = { ...evento, tipoBase: evento.tipo };
  for (const campo of CAMPOS_TRADUCIBLES) {
    const valor = traduccion[campo];
    if (valor != null && valor !== "") resultado[campo] = valor;
  }
  return resultado;
}
