/**
 * Textos cortos de la tarjeta «Tu perfil» (Spec 068). Funciones puras: sin almacenamiento ni reloj.
 * Cada una devuelve el número y la unidad por separado, para que `Metrica` los pinte con su estilo.
 */

const plural = (n, singular, pluralTexto) => (n === 1 ? singular : pluralTexto);

/**
 * @param {number} anios
 * @returns {{ valor: string, unidad: string }}
 */
export function textoEdadCorto(anios) {
  const n = Math.max(0, Math.floor(Number(anios) || 0));
  return { valor: String(n), unidad: plural(n, 'año', 'años') };
}

/**
 * Regla: 1 año o más → años; si no, 1 mes o más → meses; si no, días; 0 días → «Hoy».
 * @param {{ mesesTotales?: number, dias?: number }} info - de `calcularTiempoEntrenando`
 * @returns {{ valor: string, unidad: string }}
 */
export function textoEntrenoCorto(info) {
  const meses = Math.max(0, Math.floor(Number(info?.mesesTotales) || 0));
  const dias = Math.max(0, Math.floor(Number(info?.dias) || 0));
  if (meses >= 12) {
    const anios = Math.floor(meses / 12);
    return { valor: String(anios), unidad: plural(anios, 'año', 'años') };
  }
  if (meses >= 1) return { valor: String(meses), unidad: plural(meses, 'mes', 'meses') };
  if (dias >= 1) return { valor: String(dias), unidad: plural(dias, 'día', 'días') };
  return { valor: 'Empiezas', unidad: '' };
}

/**
 * Un decimal solo si no es entero, con coma: 74 → «74», 74.46 → «74,5».
 * @param {number} kg
 * @returns {string}
 */
export function textoPesoCorto(kg) {
  const bruto = Number(kg);
  if (!Number.isFinite(bruto) || bruto <= 0) return '—';
  const n = Math.round(bruto * 10) / 10;
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}

const UNIDADES_LEIDAS = { cm: 'centímetros', kg: 'kilogramos' };

/**
 * Etiqueta accesible de una celda: «Entrenando: 27 días, desde el 01/11/2025».
 * @param {string} etiqueta
 * @param {{ valor: string, unidad?: string }} dato
 * @param {string} [pie] - ya redactado para leerse («desde el 01/11/2025»)
 */
export function etiquetaPerfil(etiqueta, dato, pie) {
  if (dato?.valor === '—') return `${etiqueta}: sin dato${pie ? `, ${pie}` : ''}`;
  const valor = dato?.valor === 'Hoy' || dato?.valor === 'Empiezas' ? String(dato.valor).toLowerCase() : String(dato?.valor ?? '');
  const unidad = dato?.unidad ? ` ${UNIDADES_LEIDAS[dato.unidad] ?? dato.unidad}` : '';
  return `${etiqueta}: ${valor}${unidad}${pie ? `, ${pie}` : ''}`;
}
