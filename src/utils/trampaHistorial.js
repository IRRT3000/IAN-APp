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
    const arriba = ids.find((id) => esSuperior(id)) ?? ids[ids.length - 1];
    const alVolver = registrados.get(arriba)?.();
    if (typeof alVolver === 'function') alVolver();
    programarReconciliacion();
  };

  const registrar = (id, obtenerAlVolver) => {
    if (!escuchando && typeof escucharPopstate === 'function') {
      escucharPopstate(alPopstate);
      escuchando = true;
    }
    registrados = new Map([...registrados, [id, obtenerAlVolver]]);
    programarReconciliacion();
    let quitado = false;
    return () => {
      if (quitado) return;
      quitado = true;
      if (!registrados.has(id)) return;
      registrados = new Map([...registrados].filter(([clave]) => clave !== id));
      programarReconciliacion();
    };
  };

  return { registrar, alPopstate, tamano: () => registrados.size, tieneEntrada: () => hayEntrada };
}
