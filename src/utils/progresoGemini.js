/**
 * Texto de progreso de un análisis con Gemini (Spec 021, plan §6).
 * Los eventos de reintento traen `reintento`, `motivo` y `status`; los de cambio de modelo traen `falloAnterior`.
 * @param {{ modelo?: string, indice?: number, total?: number, reintento?: number, motivo?: string, status?: (number|string), falloAnterior?: Object }} info
 * @param {string} textoNormal - texto a mostrar cuando no hay reintento ni fallo previo
 * @returns {string}
 */
export const textoProgresoGemini = (info = {}, textoNormal = 'Analizando...') => {
  if (info.reintento) {
    if (info.motivo === 'LIMITE') return 'Esperando el límite de uso de Gemini...';
    // Spec 262 (CA-1): sin conexión no es saturación de Gemini.
    if (info.status === 'RED') return `Sin conexión, reintentando (${info.reintento}/2)…`;
    return `Gemini está saturado, reintentando (${info.reintento}/2)...`;
  }
  if (info.falloAnterior) {
    return `Probando otro modelo (${info.indice}/${info.total})...`;
  }
  return textoNormal;
};
