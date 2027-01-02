// Extrae únicamente menciones explícitas de accesibilidad en la descripción de la fuente.
// Nunca deduce accesibilidad a partir del nombre del recinto ni inventa datos.
const PATRONES = {
  silla_ruedas: /silla[s]? de ruedas|wheelchair|gurpil[- ]?aulki|mugikortasun urriko/i,
  bano_adaptado: /baño[s]? adaptado[s]?|aseo[s]? adaptado[s]?|adapted (?:toilet|restroom|bathroom)|komun[ak]? egokitu[a-z]*|egokitutako komun/i,
  accesible: /sin barreras|step[- ]?free|(?:recinto|local|espacio|sala|edificio|instalaciones|acceso) accesibl|accesibilidad|irisgarritasun(?:a|ari)?|eskuragarri(?:a|ak)?/i,
};

export function detectarAccesibilidad(...textos) {
  const texto = textos.filter((valor) => typeof valor === "string").join(" ");
  if (!texto) return [];
  return Object.keys(PATRONES).filter((clave) => PATRONES[clave].test(texto));
}
