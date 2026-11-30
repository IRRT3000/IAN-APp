/**
 * Spec 107 (RF-2): Atrás del navegador con un modal abierto (web y PWA). Lógica pura con dependencias
 * inyectadas, como `gestorModales`.
 *
 * Mientras haya al menos un modal registrado, la app tiene una entrada propia en `history`. Un Atrás
 * (`popstate`) no sale de la app: llama al `alVolver` del modal de arriba (su `onRequestClose`) y, si
 * sigue habiendo modales, vuelve a poner la entrada. Cuando el último se cierra por otra vía (botón o
 * guardar), la entrada sobrante se quita con `history.back()` y ese `popstate` se ignora.
 *
 * Se reconcilia con un retardo corto en lugar de contar en el momento: así un cierre y una apertura en el
 * mismo instante (un diálogo que cierra un modal y abre otro) no hacen `back()` ni `pushState` de más.
 */
export const RETARDO_RECONCILIAR_MS = 50;
// Un `popstate` propio llega enseguida; pasado este tiempo la marca de «ignorar» caduca (M12) para no
// tragarse un Atrás del usuario.
export const CADUCIDAD_IGNORAR_MS = 500;

export function crearTrampaHistorial({
  obtenerHistory,
  escucharPopstate,
  esSuperior = () => false,
  programar = (fn, ms) => setTimeout(fn, ms),
  cancelar = (t) => clearTimeout(t),
  ahora = () => Date.now(),
}) {
  // id → función que devuelve el `alVolver` vigente (se lee al momento del Atrás).
  let registrados = new Map();
  // Spec 132: entradas «de fondo» (la pestaña a la vista en la web): solo se eligen si no hay ningún modal.
  let deFondo = new Set();
  let hayEntrada = false;
  let ignorarHasta = null;
  let temporizador = null;
  let escuchando = false;

  const ignorando = () => ignorarHasta !== null && ahora() <= ignorarHasta;

  const reconciliar = () => {
    temporizador = null;
    const history = obtenerHistory();
    if (!history) return;
    const n = registrados.size;
    if (n > 0 && !hayEntrada) {
      history.pushState({ ixnModal: true }, '');
      hayEntrada = true;
      return;
    }
    if (n === 0 && hayEntrada) {
      hayEntrada = false;
      ignorarHasta = ahora() + CADUCIDAD_IGNORAR_MS;
      history.back();
    }
  };

  const programarReconciliacion = () => {
    if (temporizador !== null) cancelar(temporizador);
    temporizador = programar(reconciliar, RETARDO_RECONCILIAR_MS);
  };

  const alPopstate = () => {
    if (ignorarHasta !== null) {
      const propio = ignorando();
      ignorarHasta = null;
      if (propio) return;
    }
    if (registrados.size === 0) {
      // El último modal se cerró y el Atrás llegó antes de reconciliar: la entrada ya no existe.
      hayEntrada = false;
      return;
    }
    // El usuario ya consumió la entrada propia.
    hayEntrada = false;
    const ids = [...registrados.keys()];
    const modales = ids.filter((id) => !deFondo.has(id));
    const arriba = ids.find((id) => esSuperior(id)) ?? modales[modales.length - 1] ?? ids[ids.length - 1];
    const alVolver = registrados.get(arriba)?.();
    if (typeof alVolver === 'function') alVolver();
    programarReconciliacion();
  };

  const registrar = (id, obtenerAlVolver, { fondo = false } = {}) => {
    if (!escuchando && typeof escucharPopstate === 'function') {
      escucharPopstate(alPopstate);
      escuchando = true;
    }
    registrados = new Map([...registrados, [id, obtenerAlVolver]]);
    deFondo = fondo ? new Set([...deFondo, id]) : new Set([...deFondo].filter((x) => x !== id));
    programarReconciliacion();
    let quitado = false;
    return () => {
      if (quitado) return;
      quitado = true;
      if (!registrados.has(id)) return;
      registrados = new Map([...registrados].filter(([clave]) => clave !== id));
      deFondo = new Set([...deFondo].filter((x) => x !== id));
      programarReconciliacion();
    };
  };

  return { registrar, alPopstate, tamano: () => registrados.size, tieneEntrada: () => hayEntrada };
}
