/**
 * Spec 153: reglas de texto compartidas por los prompts de la IA.
 * Los números van con cifras («70 kg», «10 repeticiones»): con letra («setenta kilos») se leen peor en pantalla y en
 * las tarjetas para compartir. Spec 256: también en el resumen del día (las cifras se leen bien en voz alta).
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
