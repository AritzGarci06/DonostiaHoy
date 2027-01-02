const SELECTOR_FOQUEABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(",");

export function trapearFoco(contenedor, evento) {
  if (evento.key !== "Tab" || !contenedor) return;
  const elementos = [...contenedor.querySelectorAll(SELECTOR_FOQUEABLE)]
    .filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!elementos.length) return;
  const primero = elementos[0];
  const ultimo = elementos[elementos.length - 1];
  if (evento.shiftKey && document.activeElement === primero) {
    evento.preventDefault();
    ultimo.focus();
  } else if (!evento.shiftKey && document.activeElement === ultimo) {
    evento.preventDefault();
    primero.focus();
  }
}
