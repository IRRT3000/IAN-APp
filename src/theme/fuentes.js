/**
 * Fuente propia (Spec 169): Barlow Condensed en títulos y cifras (≥ 20 px), Inter Tight en el resto.
 *
 * Las claves de FAMILIAS son los nombres con que `useFonts` registra cada archivo en `App.js`.
 * `familiaPara` decide con el tamaño BASE (antes de la escala de Configuración), así un texto de
 * 17 px no salta a Barlow con «Más grande». Mientras las fuentes no estén listas (o si fallan),
 * `fuentesListas()` es false y `base/Texto` deja la letra del sistema.
 */
export const FAMILIAS = {
  texto: { 400: 'InterTight_400Regular', 600: 'InterTight_600SemiBold', 700: 'InterTight_700Bold' },
  cifras: { 600: 'BarlowCondensed_600SemiBold', 700: 'BarlowCondensed_700Bold' },
};

export const UMBRAL_CIFRAS = 20;

/** Peso numérico: 'bold' → 700, '600' → 600, undefined / 'normal' / inválido → 400. */
const pesoNumerico = (fontWeight) => {
  if (fontWeight === 'bold') return 700;
  const n = Number(fontWeight);
  return Number.isFinite(n) && n > 0 ? n : 400;
};

/**
 * @param {number} [fontSize] tamaño base; sin tamaño se trata como texto
 * @param {string|number} [fontWeight]
 * @returns {string} nombre de familia cargada
 */
export function familiaPara(fontSize, fontWeight) {
  const peso = pesoNumerico(fontWeight);
  if (typeof fontSize === 'number' && fontSize >= UMBRAL_CIFRAS) {
    return peso >= 700 ? FAMILIAS.cifras[700] : FAMILIAS.cifras[600];
  }
  if (peso >= 700) return FAMILIAS.texto[700];
  if (peso >= 500) return FAMILIAS.texto[600];
  return FAMILIAS.texto[400];
}

let listas = false;

/** La llama `App.js` cuando `useFonts` terminó sin error. */
export const marcarFuentesListas = (valor = true) => {
  listas = valor;
};

export const fuentesListas = () => listas;
