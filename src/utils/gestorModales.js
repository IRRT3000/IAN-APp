/**
 * Gestor de modales para web (Spec 026, RF-4 / CA-7b). Lógica pura con dependencias inyectadas:
 * - obtenerRaiz(): el contenedor de la app (#root), que queda inert + aria-hidden mientras haya modales.
 * - obtenerActivo(): el elemento con foco al abrir, para devolvérselo al cerrar ese mismo modal.
 * Mantiene una pila [{ id, focoPrevio }], así un submodal devuelve el foco a quien lo abrió.
 */
export function crearGestorModales({ obtenerRaiz, obtenerActivo }) {
  let pila = [];
  let openerOriginal = null;
  const oyentes = new Set();

  const notificar = () => oyentes.forEach((fn) => fn());

  const ocultarRaiz = () => {
    const raiz = obtenerRaiz();
    if (!raiz) return;
    raiz.setAttribute('aria-hidden', 'true');
    raiz.inert = true;
  };

  const mostrarRaiz = () => {
    const raiz = obtenerRaiz();
    if (!raiz) return;
    raiz.removeAttribute('aria-hidden');
    raiz.inert = false;
  };

  const abrir = (id) => {
    if (pila.some((e) => e.id === id)) return;
    const activo = obtenerActivo();
    if (pila.length === 0) openerOriginal = activo || null;
    pila = [...pila, { id, focoPrevio: activo || null }];
    if (pila.length === 1) ocultarRaiz();
    notificar();
  };

  const enfocable = (nodo) => Boolean(nodo && nodo.isConnected && typeof nodo.focus === 'function');

  const cerrar = (id) => {
    const indice = pila.findIndex((e) => e.id === id);
    if (indice < 0) return;
    const entrada = pila[indice];
    pila = pila.filter((e) => e.id !== id);
    if (pila.length === 0) mostrarRaiz();
    // Spec 096 (B1): si el control que lo abrió ya no existe (p. ej. el botón de un diálogo que se cerró),
    // el foco va al que abrió el modal de debajo, o al primer opener cuando la pila se vacía.
    const candidatos = [entrada.focoPrevio, ...pila.slice(0, indice).reverse().map((e) => e.focoPrevio)];
    if (pila.length === 0) candidatos.push(openerOriginal);
    const destino = candidatos.find(enfocable);
    if (pila.length === 0) openerOriginal = null;
    if (destino) destino.focus({ preventScroll: true });
    notificar();
  };

  const esSuperior = (id) => pila.length > 0 && pila[pila.length - 1].id === id;

  const suscribir = (fn) => {
    oyentes.add(fn);
    return () => oyentes.delete(fn);
  };

  return { abrir, cerrar, esSuperior, suscribir, tamano: () => pila.length };
}
