/**
 * Spec 108 (RF-4, RF-5): nombre de los diálogos y foco de respaldo en la web.
 * Funciones puras sobre nodos del DOM (se prueban con objetos simulados); `enfocarRespaldo` es la única
 * que lee `document` y solo actúa en la web.
 */
import { Platform } from 'react-native';

let contadorIds = 0;
const crearIdPorDefecto = () => {
  contadorIds += 1;
  return `ixn-titulo-dialogo-${contadorIds}`;
};

const textoDe = (nodo) => String(nodo?.textContent ?? '').trim();

/**
 * Enlaza el diálogo con su nombre: el primer `[role="heading"]` con texto recibe un id (si no lo tiene) y
 * el diálogo, `aria-labelledby`. Sin encabezado con texto, la `etiqueta` pasa a `aria-label`.
 * Devuelve el encabezado enlazado o null.
 */
export function enlazarTitulo(dialogo, { etiqueta, crearId = crearIdPorDefecto } = {}) {
  if (!dialogo || typeof dialogo.querySelector !== 'function') return null;
  const encabezados = typeof dialogo.querySelectorAll === 'function'
    ? Array.from(dialogo.querySelectorAll('[role="heading"]'))
    : [dialogo.querySelector('[role="heading"]')].filter(Boolean);
  const titulo = encabezados.find((h) => textoDe(h)) || null;
  if (titulo) {
    if (!titulo.id) titulo.id = crearId();
    dialogo.setAttribute('aria-labelledby', titulo.id);
    return titulo;
  }
  if (etiqueta) {
    dialogo.removeAttribute?.('aria-labelledby');
    dialogo.setAttribute('aria-label', String(etiqueta));
  }
  return null;
}

/** Visible: sin ancestro con `aria-hidden="true"` ni `inert`, y con `offsetParent` (no `display: none`). */
export function esVisible(nodo) {
  if (!nodo || nodo.offsetParent === null) return false;
  let actual = nodo;
  while (actual) {
    if (actual.inert === true) return false;
    if (typeof actual.getAttribute === 'function' && actual.getAttribute('aria-hidden') === 'true') return false;
    actual = actual.parentElement || null;
  }
  return true;
}

/** `body` y `documentElement` no cuentan como destino de foco (B1). */
export const esRaizDocumento = (nodo) => /^(BODY|HTML)$/i.test(String(nodo?.tagName ?? ''));

/** El primer encabezado visible dentro de `raiz` (el título de la pantalla activa). */
export function buscarTituloPantalla(raiz) {
  if (!raiz || typeof raiz.querySelectorAll !== 'function') return null;
  return Array.from(raiz.querySelectorAll('[role="heading"]')).find(esVisible) || null;
}

/** El título del diálogo de arriba (o el propio diálogo si no tiene). */
export function buscarTituloModalSuperior(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return null;
  const dialogos = doc.querySelectorAll('[aria-modal="true"]');
  const dialogo = dialogos[dialogos.length - 1];
  if (!dialogo) return null;
  return dialogo.querySelector('[role="heading"]') || dialogo;
}

/** Con modales abiertos, el título del de arriba (nunca #root, que está inerte); si no, el de la pantalla. */
export function obtenerRespaldoFoco(doc) {
  if (!doc) return null;
  const hayModal = typeof doc.querySelector === 'function' && doc.querySelector('[aria-modal="true"]');
  if (hayModal) return buscarTituloModalSuperior(doc);
  return buscarTituloPantalla(doc.getElementById?.('root'));
}

/** Da el foco a un nodo que no es control (le pone `tabindex="-1"` si no lo tiene). */
export function enfocarNodo(nodo) {
  if (!nodo || typeof nodo.focus !== 'function') return false;
  if (typeof nodo.hasAttribute === 'function' && !nodo.hasAttribute('tabindex')) nodo.setAttribute('tabindex', '-1');
  nodo.focus({ preventScroll: true });
  return true;
}

/** El foco está perdido: en `body`, en nada o en un nodo que ya no está en la página. */
export const focoPerdido = (activo) => !activo || esRaizDocumento(activo) || activo.isConnected === false;

/**
 * Lleva el foco al respaldo (título del modal de arriba o de la pantalla), diferido: a los 0 ms y, si
 * aún no hay destino o el foco sigue perdido, otra vez a los 100 ms. Solo en la web.
 * Por defecto no mueve un foco que ya está en un control (`siempre: true` lo mueve igual).
 */
export function enfocarRespaldo({ siempre = false } = {}) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const intentar = (forzar) => {
    if (!forzar && !focoPerdido(document.activeElement)) return true;
    return enfocarNodo(obtenerRespaldoFoco(document));
  };
  setTimeout(() => {
    intentar(siempre);
    setTimeout(() => intentar(false), 100);
  }, 0);
}

/**
 * Enfoca el nodo con ese `id` (p. ej. el `nativeID` de una tarjeta) a los `esperas` ms. Devuelve una
 * función que cancela los intentos. Solo en la web. Si no aparece, no toca el foco.
 */
export function enfocarPorIdDiferido(id, { esperas = [100, 300] } = {}) {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !id) return () => {};
  let hecho = false;
  const temporizadores = esperas.map((ms) =>
    setTimeout(() => {
      if (hecho) return;
      const nodo = document.getElementById(id);
      if (nodo && enfocarNodo(nodo)) hecho = true;
    }, ms)
  );
  return () => temporizadores.forEach(clearTimeout);
}

/**
 * Spec 236: como `enfocarPorIdDiferido`, pero busca el primer nodo cuyo `aria-label` empieza por `etiqueta`
 * (la casilla de una serie con tipo añade «, calentamiento»…). Solo en la web; si no aparece, no toca el foco.
 */
export function enfocarPorEtiquetaDiferido(etiqueta, { esperas = [100, 300] } = {}) {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !etiqueta) return () => {};
  const valor = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(etiqueta) : etiqueta.replace(/"/g, '\\"');
  let hecho = false;
  const temporizadores = esperas.map((ms) =>
    setTimeout(() => {
      if (hecho) return;
      const nodo = document.querySelector(`[aria-label^="${valor}"]`);
      if (nodo && enfocarNodo(nodo)) hecho = true;
    }, ms)
  );
  return () => temporizadores.forEach(clearTimeout);
}
