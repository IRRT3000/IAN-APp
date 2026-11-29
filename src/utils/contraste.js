/**
 * Spec 110 (RF-5): contraste WCAG 2.2 entre dos colores hex (#RGB o #RRGGBB), de 1 a 21.
 * Luminancia relativa: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 */
const normalizarHex = (hex) => {
  const s = String(hex ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) return s.split('').map((c) => c + c).join('');
  if (/^[0-9a-f]{6}$/i.test(s)) return s;
  return null;
};

/** Luminancia relativa (0 a 1) de un color hex; `null` si el color no es válido. */
export function luminanciaRelativa(hex) {
  const s = normalizarHex(hex);
  if (!s) return null;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(s.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste entre dos colores (el orden no importa); `null` si alguno no es válido. */
export function contraste(a, b) {
  const la = luminanciaRelativa(a);
  const lb = luminanciaRelativa(b);
  if (la === null || lb === null) return null;
  const [claro, oscuro] = la >= lb ? [la, lb] : [lb, la];
  return (claro + 0.05) / (oscuro + 0.05);
}
