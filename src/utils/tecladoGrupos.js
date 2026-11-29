/**
 * Spec 109: teclado en grupos y en el mapa de calor (solo web).
 *
 * Lógica de DOM pura (sin React) para poder probarla con jsdom. Un único oyente de `keydown` en fase de
 * captura sobre `document` y un único `MutationObserver` sobre `document.body` (los modales de RNW son
 * portales fuera de `#root`).
 *
 * - Grupos (`[role="radiogroup"]`, `[role="tablist"]`): flechas, Inicio y Fin mueven el foco y activan
 *   (`click`, que en RNW 0.21 dispara `onPress`); Espacio activa un radio. Enter no se toca: RNW ya lo trata.
 *   En `tablist` solo valen izquierda y derecha (arriba y abajo siguen desplazando la página).
 * - Foco itinerante: en cada grupo solo el miembro marcado (o el primero) tiene `tabindex="0"`.
 * - Mapa (`[data-mapa-calor]` con celdas `[data-fecha]` dentro de `[data-rejilla-fechas]`): las flechas
 *   mueven un día o una semana (también entre meses), Inicio y Fin van al primer y último día del mes. Solo
 *   mueven el foco: Enter y Espacio los trata RNW porque las celdas son `role="button"`.
 */
import { sumarDias } from './tendenciaPeso';

export const SEL_GRUPO = '[role="radiogroup"],[role="tablist"]';
const SEL_MIEMBRO = '[role="radio"],[role="tab"]';
const SEL_MAPA = '[data-mapa-calor]';
const SEL_REJILLA = '[data-rejilla-fechas]';
const SEL_CELDA = '[data-fecha]';

const ANTERIOR = { ArrowLeft: true, ArrowUp: true };
const SIGUIENTE = { ArrowRight: true, ArrowDown: true };
const PASO_REJILLA = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function esElemento(nodo) {
  return Boolean(nodo) && nodo.nodeType === 1;
}

function estaMarcado(el) {
  return el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-selected') === 'true';
}

/** Escribe `tabindex` solo si cambia (I6), para no provocar trabajo de más en el DOM. */
function ponerTabindex(el, valor) {
  if (el.getAttribute('tabindex') !== valor) el.setAttribute('tabindex', valor);
}

/** Miembros habilitados cuyo grupo más cercano es `grupo` (los de un grupo anidado no cuentan). */
export function miembros(grupo) {
  return Array.from(grupo.querySelectorAll(SEL_MIEMBRO)).filter(
    (m) => m.closest(SEL_GRUPO) === grupo && m.getAttribute('aria-disabled') !== 'true'
  );
}

export function activar(el) {
  el.click();
}

/** Foco itinerante de los grupos de `raiz`: tabindex 0 en el marcado (o el primero), -1 en el resto. */
export function sincronizarItinerante(raiz) {
  if (!raiz || typeof raiz.querySelectorAll !== 'function') return;
  const grupos = Array.from(raiz.querySelectorAll(SEL_GRUPO));
  if (esElemento(raiz) && raiz.matches(SEL_GRUPO)) grupos.unshift(raiz);
  grupos.forEach((grupo) => {
    const lista = miembros(grupo);
    if (!lista.length) return;
    const elegido = lista.find(estaMarcado) || lista[0];
    lista.forEach((m) => ponerTabindex(m, m === elegido ? '0' : '-1'));
  });
}

// Celda recordada (último foco) por mapa. WeakMap: si el mapa se desmonta, se olvida solo.
const recordadas = new WeakMap();

function celdaInicialMapa(mapa, celdas) {
  const recordada = recordadas.get(mapa);
  if (recordada) {
    const celda = celdas.find((c) => c.getAttribute('data-fecha') === recordada);
    if (celda) return celda;
  }
  const hoy = celdas.find((c) => c.getAttribute('data-hoy') === '1');
  if (hoy) return hoy;
  const noFuturas = celdas.filter((c) => c.getAttribute('aria-disabled') !== 'true');
  return noFuturas[noFuturas.length - 1] || celdas[0];
}

/** Foco itinerante de los mapas de `raiz`: una sola celda con tabindex 0 por mapa. */
export function sincronizarMapas(raiz) {
  if (!raiz || typeof raiz.querySelectorAll !== 'function') return;
  const mapas = Array.from(raiz.querySelectorAll(SEL_MAPA));
  if (esElemento(raiz) && raiz.matches(SEL_MAPA)) mapas.unshift(raiz);
  mapas.forEach((mapa) => {
    const celdas = Array.from(mapa.querySelectorAll(SEL_CELDA));
    if (!celdas.length) return;
    const elegida = celdaInicialMapa(mapa, celdas);
    celdas.forEach((c) => {
      ponerTabindex(c, c === elegida ? '0' : '-1');
      // RF-3: los días futuros se enfocan pero siguen deshabilitados. RNW pinta `role="button"` como
      // `<button>` y le pone `disabled` con `aria-disabled`, y un `<button disabled>` no admite foco: se quita
      // solo el atributo nativo. Sigue `aria-disabled="true"` y RNW no dispara `onPress` (su prop `disabled`).
      if (c.getAttribute('aria-disabled') === 'true' && c.hasAttribute('disabled')) c.removeAttribute('disabled');
    });
  });
}

/** Marca `celda` como la parada de Tab de su mapa (I6: en el momento, sin esperar al observador). */
function recordarCelda(celda) {
  const mapa = celda.closest(SEL_MAPA);
  if (!mapa) return;
  recordadas.set(mapa, celda.getAttribute('data-fecha'));
  mapa.querySelectorAll(SEL_CELDA).forEach((c) => ponerTabindex(c, c === celda ? '0' : '-1'));
}

function buscarCelda(contenedor, fecha) {
  return Array.from(contenedor.querySelectorAll(SEL_CELDA)).find((c) => c.getAttribute('data-fecha') === fecha) || null;
}

function destinoRejilla(celda, tecla) {
  const rejilla = celda.closest(SEL_REJILLA);
  if (!rejilla) return undefined;
  if (tecla === 'Home' || tecla === 'End') {
    const delMes = Array.from(rejilla.querySelectorAll(SEL_CELDA));
    return (tecla === 'Home' ? delMes[0] : delMes[delMes.length - 1]) || null;
  }
  const paso = PASO_REJILLA[tecla];
  if (paso === undefined) return undefined;
  const fecha = sumarDias(celda.getAttribute('data-fecha'), paso);
  return buscarCelda(celda.closest(SEL_MAPA) || rejilla, fecha);
}

function destinoGrupo(el, grupo, tecla) {
  const esTablist = grupo.getAttribute('role') === 'tablist';
  // M11: en las pestañas, arriba y abajo no se capturan (desplazan la página).
  if (esTablist && (tecla === 'ArrowUp' || tecla === 'ArrowDown')) return undefined;
  const lista = miembros(grupo);
  if (!lista.length) return undefined;
  const i = lista.indexOf(el);
  if (tecla === 'Home') return lista[0];
  if (tecla === 'End') return lista[lista.length - 1];
  if (SIGUIENTE[tecla]) return lista[i < 0 ? 0 : (i + 1) % lista.length];
  if (ANTERIOR[tecla]) return lista[i < 0 ? lista.length - 1 : (i - 1 + lista.length) % lista.length];
  return undefined;
}

function manejarTecla(evento) {
  // I4: no pisar a quien ya lo trató, ni la composición (IME), ni los atajos con modificadores.
  if (evento.defaultPrevented || evento.isComposing) return;
  if (evento.ctrlKey || evento.altKey || evento.metaKey || evento.shiftKey) return;
  const el = evento.target;
  if (!esElemento(el)) return;
  const tecla = evento.key;

  const celda = el.matches(SEL_CELDA) && el.closest(SEL_REJILLA) ? el : null;
  if (celda) {
    const destino = destinoRejilla(celda, tecla);
    if (destino === undefined) return; // tecla que la rejilla no trata (Enter, Espacio, Tab…)
    evento.preventDefault();
    if (!destino || destino === celda) return;
    recordarCelda(destino);
    destino.focus();
    return;
  }

  if (!el.matches(SEL_MIEMBRO)) return;
  const grupo = el.closest(SEL_GRUPO);
  if (!grupo) return;

  if (tecla === ' ' || tecla === 'Spacebar') {
    if (el.getAttribute('role') !== 'radio') return;
    evento.preventDefault();
    if (!estaMarcado(el)) activar(el);
    return;
  }

  const destino = destinoGrupo(el, grupo, tecla);
  if (!destino) return;
  evento.preventDefault();
  if (destino === el) return;
  destino.focus();
  // I5: no se activa lo que ya está marcado.
  if (!estaMarcado(destino)) activar(destino);
}

function manejarFoco(evento) {
  const el = evento.target;
  if (esElemento(el) && el.matches(SEL_CELDA) && el.closest(SEL_MAPA)) recordarCelda(el);
}

/**
 * Instala el gestor una sola vez. Devuelve la función que lo quita.
 * `documento.defaultView` aporta `MutationObserver` y `requestAnimationFrame` (en los tests, los de jsdom).
 */
export function instalarTecladoGrupos(documento) {
  if (!documento || typeof documento.addEventListener !== 'function') return () => {};
  const ventana = documento.defaultView || {};
  const programar =
    typeof ventana.requestAnimationFrame === 'function'
      ? (fn) => ventana.requestAnimationFrame(fn)
      : (fn) => setTimeout(fn, 16);
  const cancelar =
    typeof ventana.cancelAnimationFrame === 'function'
      ? (id) => ventana.cancelAnimationFrame(id)
      : (id) => clearTimeout(id);

  let pendiente = null;
  const sincronizar = () => {
    pendiente = null;
    const raiz = documento.body;
    sincronizarItinerante(raiz);
    sincronizarMapas(raiz);
  };
  const agendar = () => {
    if (pendiente === null) pendiente = programar(sincronizar);
  };

  documento.addEventListener('keydown', manejarTecla, true);
  documento.addEventListener('focusin', manejarFoco, true);

  let observador = null;
  const Observador = ventana.MutationObserver;
  if (typeof Observador === 'function' && documento.body) {
    // I7 (y re-revisión): solo las mutaciones que añaden elementos o cambian aria-checked/aria-selected.
    observador = new Observador((mutaciones) => {
      const relevante = mutaciones.some(
        (m) => m.type === 'attributes' || Array.from(m.addedNodes || []).some(esElemento)
      );
      if (relevante) agendar();
    });
    observador.observe(documento.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-checked', 'aria-selected'],
    });
  }
  sincronizar();

  return () => {
    documento.removeEventListener('keydown', manejarTecla, true);
    documento.removeEventListener('focusin', manejarFoco, true);
    if (observador) observador.disconnect();
    if (pendiente !== null) cancelar(pendiente);
    pendiente = null;
  };
}
