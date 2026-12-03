/**
 * Spec 153: reglas de texto compartidas por los prompts de la IA.
 * Los números van con cifras («70 kg», «10 repeticiones»): con letra («setenta kilos») se leen peor en pantalla y en
 * las tarjetas para compartir. Spec 256: también en el resumen del día (las cifras se leen bien en voz alta).
 * Spec 264: red de tildes (`conTildes`) y un único recorte por frase o palabra (`recortarTextoIA`).
 */
export const REGLA_NUMEROS_CON_CIFRAS = 'Escribe los números con cifras (70 kg, 10 repeticiones, 3 días); nunca con letra.';

/** Spec 256 (CA-1): regla común de ortografía para todos los prompts. */
export const REGLA_ORTOGRAFIA = 'Escribe en español correcto, con todas sus tildes, y los decimales con coma: 74,5 kg.';

export const EJEMPLO_NUMEROS_CON_CIFRAS =
  'Bien: «Completaste 10 repeticiones con 70 kg». Mal: «Completaste diez repeticiones con setenta kilos».';

const UNIDADES = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciséis: 16, dieciseis: 16, diecisiete: 17, dieciocho: 18,
  diecinueve: 19, veinte: 20, veintiún: 21, veintiuno: 21, veintiuna: 21, veintidós: 22, veintidos: 22, veintitrés: 23,
  veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiséis: 26, veintiseis: 26, veintisiete: 27, veintiocho: 28,
  veintinueve: 29,
};
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const UNIDAD_MEDIDA = '(repeticiones|repeticion|repetición|reps|series|serie|kilos|kilo|kg|días|dias|día|dia|semanas|semana|minutos|minuto|horas|hora|vasos|vaso|sesiones|sesión|sesion|ejercicios|ejercicio)';
const PALABRA_NUMERO = String.raw`(cien|(?:treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)(?:\s+y\s+(?:un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve))?|veinti\S+|dieci\S+|cero|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|veinte)`;
const RE_NUMERO_CON_UNIDAD = new RegExp(String.raw`(^|[^\p{L}])` + PALABRA_NUMERO + String.raw`\s+` + UNIDAD_MEDIDA + String.raw`(?![\p{L}])`, 'giu');

const valorDe = (palabra) => {
  const p = palabra.toLowerCase().replace(/\s+/g, ' ');
  if (p === 'cien') return 100;
  if (p in UNIDADES) return UNIDADES[p];
  const [dec, , uni] = p.split(' ');
  if (dec in DECENAS) return DECENAS[dec] + (uni ? UNIDADES[uni] ?? NaN : 0);
  return NaN;
};

/**
 * Spec 153: red para cuando la IA escribe con letra un número seguido de su unidad: «setenta kilos» → «70 kg»,
 * «diez repeticiones» → «10 repeticiones». Solo toca número + unidad (no «una idea» ni «un día» suelto sin cifra útil:
 * «un día» → «1 día» se evita dejando intactos uno/una/un). No lanza: si algo no cuadra, deja el texto igual.
 */
export function cifrasEnTexto(texto) {
  if (typeof texto !== 'string') return texto;
  try {
    return texto.replace(RE_NUMERO_CON_UNIDAD, (todo, pre, palabra, unidad) => {
      if (/^(un|uno|una)$/i.test(palabra)) return todo;
      const n = valorDe(palabra);
      if (!Number.isFinite(n)) return todo;
      const u = /^kilos?$/i.test(unidad) ? 'kg' : unidad;
      return `${pre}${n} ${u}`;
    });
  } catch {
    return texto;
  }
}

/** Spec 264 (CA-1): palabras que en esta app nunca son correctas sin tilde. Lista cerrada: nada ambiguo («mas», «esta»). */
const PALABRAS_CON_TILDE = Object.freeze({
  sesion: 'sesión', proxima: 'próxima', proximo: 'próximo', proximas: 'próximas', proximos: 'próximos',
  hidratacion: 'hidratación', tambien: 'también', rapido: 'rápido', rapida: 'rápida', rapidos: 'rápidos',
  rapidas: 'rápidas', musculo: 'músculo', musculos: 'músculos', proteina: 'proteína', proteinas: 'proteínas',
  energia: 'energía', dia: 'día', dias: 'días', despues: 'después', ademas: 'además', ultima: 'última',
  ultimo: 'último', ultimas: 'últimas', ultimos: 'últimos', calorias: 'calorías', recuperacion: 'recuperación',
  alimentacion: 'alimentación', nutricion: 'nutrición', repeticion: 'repetición', tecnica: 'técnica',
  tecnicas: 'técnicas', facil: 'fácil', dificil: 'difícil', minimo: 'mínimo', maximo: 'máximo', manten: 'mantén',
  hidratate: 'hidrátate',
});
const RE_SIN_TILDE = new RegExp(
  String.raw`(^|[^\p{L}\p{N}])(` + Object.keys(PALABRAS_CON_TILDE).join('|') + String.raw`)(?![\p{L}\p{N}])`,
  'giu'
);

/**
 * Spec 264 (CA-1): red para cuando la IA escribe sin tilde una palabra de la lista cerrada. Solo palabras completas;
 * respeta mayúscula inicial y texto en mayúsculas. No lanza: si algo no cuadra, deja el texto igual.
 */
export function conTildes(texto) {
  if (typeof texto !== 'string') return texto;
  try {
    return texto.replace(RE_SIN_TILDE, (todo, pre, palabra) => {
      const correcta = PALABRAS_CON_TILDE[palabra.toLowerCase()];
      if (!correcta) return todo;
      if (palabra.length > 1 && palabra === palabra.toUpperCase()) return pre + correcta.toUpperCase();
      if (palabra[0] === palabra[0].toUpperCase()) return pre + correcta[0].toUpperCase() + correcta.slice(1);
      return pre + correcta;
    });
  } catch {
    return texto;
  }
}

/** Prefijo más largo de puntos de código enteros cuyo largo UTF-16 no pasa de `limite` (no parte un emoji). */
const prefijoQueCabe = (texto, limite) => {
  let largo = 0;
  let salida = '';
  for (const c of Array.from(texto)) {
    if (largo + c.length > limite) break;
    largo += c.length;
    salida += c;
  }
  return salida;
};

/**
 * Spec 264 (CA-3): recorte único de los textos de la IA. Normaliza espacios y, si no cabe, corta al final de una frase
 * (sin «…») o de una palabra (con «…») que quede en la segunda mitad del límite; si no, corte duro con «…».
 * Nunca pasa de `max` ni en `.length` ni en puntos de código.
 */
export function recortarTextoIA(v, max) {
  if (typeof v !== 'string') return '';
  const limpio = v.replace(/\s+/g, ' ').trim();
  if (limpio.length <= max) return limpio;
  const enteroMax = prefijoQueCabe(limpio, max);
  for (let i = enteroMax.length - 1; i >= max / 2; i -= 1) {
    if ('.!?'.includes(enteroMax[i]) && limpio[i + 1] === ' ') return enteroMax.slice(0, i + 1);
  }
  const conPuntos = prefijoQueCabe(limpio, max - 1);
  const espacio = conPuntos.lastIndexOf(' ');
  if (espacio >= max / 2) {
    const corte = conPuntos.slice(0, espacio).replace(/[\s,;:]+$/, '');
    if (corte.length >= max / 2) return `${corte}…`;
  }
  return `${conPuntos.trimEnd()}…`;
}
