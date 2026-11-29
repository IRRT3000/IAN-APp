/**
 * Emisor del diálogo de la app en la web (Spec 096, RF-5 y RF-7). Mismo patrón que
 * `confirmacionGuardado.js`: `mostrarAlerta` llama a `pedirDialogo` y <DialogoApp/>, montado una vez
 * en App, lo muestra. Si todavía nadie escucha, el aviso queda en `pendientes` hasta que se monte.
 */
const oyentes = new Set();
let pendientes = [];
let siguienteId = 1;

export const pedirDialogo = ({ titulo, mensaje, botones } = {}) => {
  const dialogo = {
    id: siguienteId++,
    titulo: String(titulo ?? ''),
    mensaje: mensaje ? String(mensaje) : '',
    botones: Array.isArray(botones) ? botones : [],
  };
  if (oyentes.size === 0) {
    pendientes = [...pendientes, dialogo];
  } else {
    oyentes.forEach((fn) => fn(dialogo));
  }
  return dialogo.id;
};

/** Devuelve los avisos pedidos antes de montarse el diálogo y vacía la lista. */
export const tomarPendientes = () => {
  const lista = pendientes;
  pendientes = [];
  return lista;
};

/** Entrega primero los pendientes y luego los avisos nuevos. */
export const suscribirDialogo = (fn) => {
  oyentes.add(fn);
  tomarPendientes().forEach((d) => fn(d));
  return () => oyentes.delete(fn);
};

/** El botón de cancel; si no hay, el último; con la lista vacía, -1. */
export const indiceBotonInicial = (botones) => {
  const lista = Array.isArray(botones) ? botones : [];
  if (lista.length === 0) return -1;
  const cancel = lista.findIndex((b) => b?.style === 'cancel');
  return cancel >= 0 ? cancel : lista.length - 1;
};

/** El botón de cancel; si hay uno solo, 0; si no, -1 (cerrar sin ejecutar nada). */
export const indiceBotonEscape = (botones) => {
  const lista = Array.isArray(botones) ? botones : [];
  const cancel = lista.findIndex((b) => b?.style === 'cancel');
  if (cancel >= 0) return cancel;
  return lista.length === 1 ? 0 : -1;
};

/** Solo para tests: vacía oyentes y pendientes. */
export const reiniciarDialogoParaTests = () => {
  oyentes.clear();
  pendientes = [];
};
