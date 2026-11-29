/**
 * Spec 119: HTML del informe mensual (una página A4, letra grande, blanco y negro). Lógica pura.
 * Todo texto que viene del usuario (ejercicios, materias) pasa por `escaparHtml`.
 */
import { formatearDecimal } from './formatoNumero';
import { conNumero } from './plural';
import { NOMBRES_MESES_COMPLETOS } from './dateUtilsLocal';

const NBSP = ' ';
export const LARGO_MAX_NOMBRE = 28;
export const SIN_REGISTROS = 'Sin registros este mes';
export const PIE_INFORME = 'Hecho con IXN. No sustituye la opinión de un profesional de la salud.';

/** Escapa `& < > " '` para meter un texto en HTML. */
export function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Recorta a 28 caracteres (contando «…») para que el informe no pase a otra página. */
export function recortarNombre(texto, max = LARGO_MAX_NOMBRE) {
  const letras = Array.from(String(texto ?? '').trim());
  return letras.length > max ? `${letras.slice(0, max - 1).join('')}…` : letras.join('');
}

/** «2026-11-29» → «29 de noviembre de 2026». */
export function fechaLarga(fecha) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha ?? ''));
  if (!m) return '';
  return `${Number(m[3])} de ${NOMBRES_MESES_COMPLETOS[Number(m[2]) - 1].toLowerCase()} de ${m[1]}`;
}

/** «29 de noviembre». */
const diaYMes = (fecha) => fechaLarga(fecha).replace(/ de \d{4}$/, '');

const num = (n, decimales = 0) => formatearDecimal(n, { decimales });
const conUnidad = (n, unidad, decimales = 0) => `${num(n, decimales)}${NBSP}${unidad}`;
const conSigno = (n) => (n > 0 ? `+${num(n, 1)}` : n < 0 ? `−${num(Math.abs(n), 1)}` : '0');

const fila = (etiqueta, valor) =>
  `<div class="fila"><span class="etq">${escaparHtml(etiqueta)}</span> <strong>${escaparHtml(valor)}</strong></div>`;

/** Top 3: el nombre se recorta con «…» y la cifra nunca (va aparte, sin encoger). */
const listaTop = (items) =>
  items.length > 0
    ? `<ol>${items
        .map(
          ({ nombre, cifra }, i) =>
            `<li><span class="num">${i + 1}.</span><span class="nom">${escaparHtml(recortarNombre(nombre))}</span><span class="cifra">${escaparHtml(cifra)}</span></li>`
        )
        .join('')}</ol>`
    : '';

const area = (titulo, cuerpo) =>
  `<section class="area"><h2>${escaparHtml(titulo)}</h2>${cuerpo || `<p class="vacio">${SIN_REGISTROS}</p>`}</section>`;

function cuerpoEntrenos(e) {
  if (!e || e.dias === 0) return '';
  return [
    fila('Días con entreno:', conNumero(e.dias, 'día', 'días')),
    fila('Sesiones de fuerza:', String(e.sesionesFuerza)),
    fila('Cardio:', conUnidad(e.minutosCardio, 'min')),
    e.top.length > 0 ? '<p class="sub">Lo que más hiciste:</p>' : '',
    listaTop(e.top.map((t) => ({ nombre: t.nombre, cifra: `(${conNumero(t.veces, 'vez', 'veces')})` }))),
  ].join('');
}

const frenteA = (valor, meta, unidad) =>
  meta ? `${conUnidad(valor, unidad)} de ${conUnidad(meta, unidad)}` : conUnidad(valor, unidad);

function cuerpoNutricion(n) {
  if (!n || n.dias === 0) return '';
  return [
    fila('Días con comida anotada:', conNumero(n.dias, 'día', 'días')),
    fila('Calorías por día:', frenteA(n.kcalProm, n.metaKcal, 'kcal')),
    fila('Proteína por día:', frenteA(n.protProm, n.metaProt, 'g')),
    n.metaKcal || n.metaProt ? '<p class="nota">Promedio de los días anotados, frente a tu meta.</p>' : '',
  ].join('');
}

function cuerpoAgua(a) {
  if (!a || a.diasConDato === 0) return '';
  return [
    fila('Promedio diario:', conUnidad(a.promMl / 1000, 'L', 2)),
    fila('Días con la meta cumplida:', `${a.diasMeta} de ${conNumero(a.diasConDato, 'día', 'días')}`),
    a.metaMl ? `<p class="nota">Meta: ${escaparHtml(conUnidad(a.metaMl / 1000, 'L', 2))} al día.</p>` : '',
  ].join('');
}

function cuerpoPeso(p) {
  if (!p || !p.primero) return '';
  if (p.registros === 1) {
    return fila('Único registro:', `${conUnidad(p.primero.pesoKg, 'kg', 1)} (${diaYMes(p.primero.fecha)})`);
  }
  return [
    fila('Primero:', `${conUnidad(p.primero.pesoKg, 'kg', 1)} (${diaYMes(p.primero.fecha)})`),
    fila('Último:', `${conUnidad(p.ultimo.pesoKg, 'kg', 1)} (${diaYMes(p.ultimo.fecha)})`),
    fila('Diferencia:', `${conSigno(p.diferencia)}${NBSP}kg`),
  ].join('');
}

function cuerpoAnimoSueno(animo, sueno) {
  const partes = [];
  if (animo?.dias > 0) {
    partes.push(fila('Ánimo promedio:', `${num(animo.prom, 1)} de 5 (${conNumero(animo.dias, 'día', 'días')})`));
  }
  if (sueno?.dias > 0) {
    partes.push(fila('Sueño promedio:', `${conUnidad(sueno.prom, 'h', 1)} (${conNumero(sueno.dias, 'día', 'días')})`));
  }
  return partes.join('');
}

function cuerpoEstudio(s) {
  if (!s || s.sesiones === 0) return '';
  return [
    fila('Tiempo total:', conUnidad(s.minutos, 'min')),
    s.top.length > 0 ? '<p class="sub">Materias con más tiempo:</p>' : '',
    listaTop(s.top.map((t) => ({ nombre: t.nombre, cifra: conUnidad(t.minutos, 'min') }))),
  ].join('');
}

const CSS = `
@page { size: A4; margin: 16mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 14pt; line-height: 1.3; color: #000; background: #fff; }
h1 { font-size: 24pt; margin: 0 0 2pt; }
h2 { font-size: 20pt; margin: 0 0 6pt; }
.generado { font-size: 14pt; margin: 0 0 10pt; }
.rejilla { display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; }
.area { border: 1.5pt solid #000; border-radius: 6pt; padding: 8pt 10pt; break-inside: avoid; page-break-inside: avoid; min-width: 0; }
.fila { margin: 0 0 3pt; }
.etq { display: block; }
.sub, .nota, .vacio { margin: 4pt 0 2pt; }
.nota { font-size: 14pt; }
ol { margin: 0; padding: 0; list-style: none; }
li { display: flex; gap: 4pt; white-space: nowrap; }
.num { flex-shrink: 0; }
.nom { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.cifra { flex-shrink: 0; }
footer { margin-top: 10pt; font-size: 14pt; border-top: 1pt solid #000; padding-top: 6pt; }
`;

/**
 * Documento HTML completo del informe (CA-2).
 * @param {ReturnType<import('./informeMes').datosInformeMes>} datos
 * @param {{ etiquetaMes: string, generadoEl: string }} opciones `generadoEl` en `AAAA-MM-DD`.
 */
export function htmlInforme(datos, { etiquetaMes = '', generadoEl = '' } = {}) {
  const titulo = `Informe de ${etiquetaMes}`;
  const areas = [
    area('Entrenos', cuerpoEntrenos(datos?.entrenos)),
    area('Nutrición', cuerpoNutricion(datos?.nutricion)),
    area('Agua', cuerpoAgua(datos?.agua)),
    area('Peso', cuerpoPeso(datos?.peso)),
    area('Ánimo y sueño', cuerpoAnimoSueno(datos?.animo, datos?.sueno)),
    area('Estudio', cuerpoEstudio(datos?.estudio)),
  ].join('');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escaparHtml(titulo)}</title><style>${CSS}</style></head><body><h1>${escaparHtml(titulo)}</h1><p class="generado">Generado el ${escaparHtml(fechaLarga(generadoEl))}</p><div class="rejilla">${areas}</div><footer>${escaparHtml(PIE_INFORME)}</footer></body></html>`;
}
