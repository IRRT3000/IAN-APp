/**
 * Spec 131: guardas contra toques fantasma (doble toque físico, o un toque que llega justo al abrir una hoja).
 * Las pruebas de Jest disparan toques seguidos con la misma hora simulada, así que ahí las guardas van apagadas
 * salvo que una prueba las encienda. En la app, NODE_ENV nunca es 'test'.
 */
export const MARGEN_TOQUE_FANTASMA_MS = 400;

let encendidasEnPruebas = false;

export const guardasActivas = () => process.env.NODE_ENV !== 'test' || encendidasEnPruebas;

export const __encenderGuardasParaTests = (encendidas = true) => {
  encendidasEnPruebas = encendidas;
};

/** ¿Llega este toque antes de que pase el margen desde `desdeMs` (hora de `Date.now()`)? */
export const esToqueDemasiadoPronto = (desdeMs, ahoraMs = Date.now()) =>
  guardasActivas() &&
  typeof desdeMs === 'number' &&
  ahoraMs >= desdeMs &&
  ahoraMs - desdeMs < MARGEN_TOQUE_FANTASMA_MS;
