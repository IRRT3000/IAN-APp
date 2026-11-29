/**
 * Emisor de «Borrado · Deshacer» (Spec 094), con el mismo patrón que `confirmacionGuardado.js`.
 * Quien borra llama a `ofrecerDeshacer`; <AvisoDeshacer/>, montado una vez en App, lo muestra.
 * Solo hay un borrado pendiente a la vez: uno nuevo confirma el anterior, que ya no se puede deshacer.
 * `onConfirmar` (borrar fotos del disco, por ejemplo) se llama una sola vez: al expirar el aviso,
 * al llegar otro borrado o con `confirmarPendiente`. `onDeshacer` se llama solo si el usuario toca «Deshacer».
 */
const oyentes = new Set();
let pendiente = null;
let siguienteId = 1;

const ejecutarConfirmacion = async (aviso) => {
  if (!aviso || typeof aviso.onConfirmar !== 'function') return;
  try {
    await aviso.onConfirmar();
  } catch {
    // Confirmar solo limpia (fotos huérfanas como mucho): falla en silencio, sin LogBox.
  }
};

/**
 * Ofrece deshacer un borrado ya hecho.
 * `textoDeshecho` (Spec 102) es lo que se anuncia al deshacer; por defecto, «Recuperado».
 * @param {{ texto: string, textoDeshecho?: string, onDeshacer: () => Promise<any>|any, onConfirmar?: () => Promise<any>|any }} aviso
 * @returns {number} id del aviso
 */
export const ofrecerDeshacer = ({ texto, textoDeshecho, onDeshacer, onConfirmar } = {}) => {
  const anterior = pendiente;
  pendiente = {
    id: siguienteId++,
    texto: String(texto || 'Borrado'),
    textoDeshecho: String(textoDeshecho || 'Recuperado'),
    onDeshacer,
    onConfirmar,
  };
  if (anterior) ejecutarConfirmacion(anterior);
  const actual = pendiente;
  oyentes.forEach((fn) => fn({ id: actual.id, texto: actual.texto, textoDeshecho: actual.textoDeshecho }));
  return actual.id;
};

/**
 * Suscribe el aviso visible: recibe `{ id, texto }` al ofrecer y `null` cuando el pendiente
 * se confirma desde fuera (p. ej. al restaurar un respaldo), para ocultarse. Devuelve la función para cancelar.
 */
export const suscribirDeshacer = (fn) => {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
};

/**
 * Confirma el borrado pendiente (si `id` se indica, solo si sigue siendo ese).
 * La llaman el aviso al expirar o al desmontarse y la restauración de un respaldo.
 * @param {number} [id]
 * @returns {Promise<void>}
 */
export const confirmarPendiente = async (id) => {
  if (!pendiente || (id !== undefined && pendiente.id !== id)) return;
  const aviso = pendiente;
  pendiente = null;
  oyentes.forEach((fn) => fn(null));
  await ejecutarConfirmacion(aviso);
};

/**
 * Deshace el borrado pendiente `id`. Lanza si la restauración falla (el aviso muestra la alerta).
 * @param {number} id
 * @returns {Promise<boolean>} false si ese aviso ya no estaba pendiente
 */
export const deshacerPendiente = async (id) => {
  if (!pendiente || pendiente.id !== id) return false;
  const aviso = pendiente;
  pendiente = null;
  try {
    if (typeof aviso.onDeshacer === 'function') await aviso.onDeshacer();
  } catch (error) {
    // El registro sigue borrado: el borrado queda definitivo (sus fotos se limpian) y se avisa.
    await ejecutarConfirmacion(aviso);
    throw error;
  }
  return true;
};

/** Solo para tests: olvida el pendiente sin confirmarlo. */
export const reiniciarDeshacerParaTests = () => {
  pendiente = null;
};
