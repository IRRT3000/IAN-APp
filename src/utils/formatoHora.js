/**
 * Horas en formato de 24 h «HH:mm» (Spec 106, RF-7; Spec 135: siempre dos cifras, «05:39»). Lógica pura.
 * Los registros viejos guardados como «10:06 AM» se convierten solo al mostrarlos.
 */

const dosCifras = (n) => String(n).padStart(2, '0');

/** «09:05» o «21:30» a partir de una hora (0–23) y unos minutos (0–59). */
export function formatearHora24DeValores(hora, minutos) {
  const h = ((Math.floor(Number(hora)) % 24) + 24) % 24;
  const m = ((Math.floor(Number(minutos)) % 60) + 60) % 60;
  return `${dosCifras(Number.isFinite(h) ? h : 0)}:${dosCifras(Number.isFinite(m) ? m : 0)}`;
}

/** «09:05» de un `Date` local. */
export function formatearHora24(fecha = new Date()) {
  return formatearHora24DeValores(fecha.getHours(), fecha.getMinutes());
}

const FORMATO_12H = /^(\d{1,2}):(\d{2})\s*([ap])\.?\s*m\.?$/i;
const FORMATO_24H = /^(\d{1,2}):(\d{2})$/;

/**
 * Texto de hora guardado → «HH:mm». Acepta «h:mm AM/PM» (mayúsculas o minúsculas, con o sin espacio)
 * y «H:mm»/«HH:mm». Cualquier otro texto se devuelve tal cual; vacío da «».
 * @param {string} texto
 * @returns {string}
 */
export function horaParaMostrar(texto) {
  if (texto === null || texto === undefined) return '';
  const t = String(texto).trim();
  if (!t) return '';
  const doce = FORMATO_12H.exec(t);
  if (doce) {
    const h = Number(doce[1]);
    const m = Number(doce[2]);
    if (h > 12 || m > 59) return String(texto);
    const pm = doce[3].toLowerCase() === 'p';
    const h24 = (h % 12) + (pm ? 12 : 0);
    return formatearHora24DeValores(h24, m);
  }
  const veinticuatro = FORMATO_24H.exec(t);
  if (veinticuatro) {
    const h = Number(veinticuatro[1]);
    const m = Number(veinticuatro[2]);
    if (h > 23 || m > 59) return String(texto);
    return formatearHora24DeValores(h, m);
  }
  return String(texto);
}
