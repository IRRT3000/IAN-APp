/**
 * Gestor de modales para web (Spec 026, RF-4 / CA-7b). Lógica pura con dependencias inyectadas:
 * - obtenerRaiz(): el contenedor de la app (#root), que queda inert + aria-hidden mientras haya modales.
 * - obtenerActivo(): el elemento con foco al abrir, para devolvérselo al cerrar ese mismo modal. `abrir(id, opener)`
 *   (Spec 137) usa antes `opener` si es enfocable y sigue en la página.
 * - obtenerRespaldo(hayModales) (Spec 108, RF-5): adónde va el foco si no queda ningún control al que
 *   devolverlo: con `hayModales`, el título del modal de arriba; sin él, el de la pantalla (el modal que se
 *   cierra puede seguir en la página mientras se funde, así que no se mira el DOM para decidirlo). Con la pila vacía se pide diferido (0 ms y otra
 *   vez a 100 ms si no hubo destino), cuando la pantalla ya salió del estado inerte.
 * - enfocarRespaldo(nodo): da el foco al nodo del respaldo (le pone `tabindex="-1"` si hace falta).
 * - programar(fn, ms): `setTimeout` inyectable para los tests.
 * Mantiene una pila [{ id, focoPrevio }], así un submodal devuelve el foco a quien lo abrió.
 * `body` y `documentElement` nunca cuentan como foco al que volver (B1).
 */
const enfocarNodoPorDefecto = (nodo) => {
  if (!nodo || typeof nodo.focus !== 'function') return false;
  if (typeof nodo.hasAttribute === 'function' && !nodo.hasAttribute('tabindex')) nodo.setAttribute('tabindex', '-1');
  nodo.focus({ preventScroll: true });
  return true;
};

export function crearGestorModales({
  obtenerRaiz,
  obtenerActivo,
  obtenerRespaldo = () => null,
  enfocarRespaldo = enfocarNodoPorDefecto,
  programar = (fn, ms) => setTimeout(fn, ms),
}) {
  let pila = [];
  let openerOriginal = null;
  // Spec 108: cuántos modales se abrieron en total, para saber si uno se abrió después de cerrar otro.
  let aperturas = 0;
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

  const esRaizDocumento = (nodo) => /^(BODY|HTML)$/i.test(String(nodo?.tagName ?? ''));
  const enfocable = (nodo) =>
    Boolean(nodo && nodo.isConnected && typeof nodo.focus === 'function' && !esRaizDocumento(nodo));

  // Spec 137 (W2): `opener` es el elemento con foco antes de abrir, guardado por quien abre; tiene prioridad
  // sobre `obtenerActivo()`, que a esas alturas puede ser ya un control de dentro del modal.
  const abrir = (id, opener) => {
    if (pila.some((e) => e.id === id)) return;
    const candidato = enfocable(opener) ? opener : obtenerActivo();
    const activo = enfocable(candidato) ? candidato : null;
    if (pila.length === 0) openerOriginal = activo || null;
    pila = [...pila, { id, focoPrevio: activo || null }];
    aperturas += 1;
    if (pila.length === 1) ocultarRaiz();
    notificar();
  };

  const cerrar = (id) => {
    const indice = pila.findIndex((e) => e.id === id);
    if (indice < 0) return;
    const entrada = pila[indice];
    const eraSuperior = indice === pila.length - 1;
    pila = pila.filter((e) => e.id !== id);
    if (pila.length === 0) mostrarRaiz();
    // Spec 108 (RF-4): se cierra uno que no es el de arriba (el catálogo que se funde debajo de la sesión
    // en vivo): su opener está bajo la pantalla inerte y su trampa pudo quitarle el foco al de arriba, así
    // que el foco vuelve al título del modal de arriba.
    if (!eraSuperior) {
      enfocarRespaldo(obtenerRespaldo(true));
      notificar();
      return;
    }
    // Spec 096 (B1): si el control que lo abrió ya no existe (p. ej. el botón de un diálogo que se cerró),
    // el foco va al que abrió el modal de debajo, o al primer opener cuando la pila se vacía.
    const candidatos = [entrada.focoPrevio, ...pila.slice(0, indice).reverse().map((e) => e.focoPrevio)];
    if (pila.length === 0) candidatos.push(openerOriginal);
    const destino = candidatos.find(enfocable);
    if (pila.length === 0) openerOriginal = null;
    if (destino) {
      destino.focus({ preventScroll: true });
    } else if (pila.length > 0) {
      // Spec 108 (B1): con modales abiertos, al título del de arriba (nunca a #root, que está inerte).
      enfocarRespaldo(obtenerRespaldo(true));
    } else {
      // Spec 108 (B1): sin modales, cuando la pantalla ya no está inerte; un reintento si aún no hay título.
      programar(() => {
        if (enfocarRespaldo(obtenerRespaldo(false))) return;
        programar(() => enfocarRespaldo(obtenerRespaldo(false)), 100);
      }, 0);
    }
    notificar();
  };

  const esSuperior = (id) => pila.length > 0 && pila[pila.length - 1].id === id;

  const suscribir = (fn) => {
    oyentes.add(fn);
    return () => oyentes.delete(fn);
  };

  return { abrir, cerrar, esSuperior, suscribir, tamano: () => pila.length, aperturas: () => aperturas };
}
