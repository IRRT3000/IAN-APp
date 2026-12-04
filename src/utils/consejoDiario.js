/**
 * Consejo diario con IA (Spec 079): contexto, prompt, esquema y validación. Funciones puras.
 * Solo se envían agregados numéricos y el objetivo del perfil (lista cerrada): nada de nombre,
 * fotos ni texto libre del usuario.
 */
import { obtenerFechaLocal } from './dateUtilsLocal';
import { EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA, recortarTextoIA } from './textoIA';
import { etiquetaObjetivo } from './textosObjetivo';
import { FRASES_ANIMO_IA, REGLA_ANIMO_CON_PALABRAS } from './textosCheckin';

/** Copia de `OBJETIVOS_PERFIL_VALIDOS` (storage.js); un test vigila que coincidan. Así nunca sale texto libre. */
export const OBJETIVOS_CONSEJO = ['Mantenimiento', 'Volumen', 'Definición', 'Recomposición'];
export const LARGO_TITULO = 60;
export const LARGO_CONSEJO = 240;
export const AREAS_CONSEJO = ['entreno', 'comida', 'agua', 'estudio', 'descanso'];
export const ACCIONES_VALIDAS = ['entreno', 'comida', 'agua', 'estudio', 'semana'];

/** Texto e icono del botón por acción: los pone la app, no la IA (RF-6). */
export const ACCIONES_CONSEJO = Object.freeze({
  entreno: { texto: 'Empezar ejercicio', icono: 'activity' },
  comida: { texto: 'Registrar comida', icono: 'pie-chart' },
  agua: { texto: '+ 250 ml', icono: 'droplet', etiqueta: '+ 250 ml: sumar un vaso de agua' },
  estudio: { texto: 'Registrar estudio', icono: 'book-open' },
  semana: { texto: 'Ver tu año', icono: 'calendar' },
});

/** Esquema de respuesta en el formato OpenAPI de Gemini (RF-5). */
export const ESQUEMA_CONSEJO = Object.freeze({
  type: 'OBJECT',
  properties: {
    titulo: { type: 'STRING' },
    consejo: { type: 'STRING' },
    area: { type: 'STRING', enum: AREAS_CONSEJO },
    accion: { type: 'STRING', enum: ACCIONES_VALIDAS },
  },
  required: ['titulo', 'consejo', 'area', 'accion'],
  propertyOrdering: ['titulo', 'consejo', 'area', 'accion'],
});

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const positivoONull = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};
const redondear1 = (n) => Math.round(n * 10) / 10;

/** Spec 254 (CA-1): franja del día por hora local: `manana` (<12), `tarde` (<18) o `noche`. */
export function franjaDelDia(hora) {
  const h = Number(hora);
  if (h < 12) return 'manana';
  if (h < 18) return 'tarde';
  return 'noche';
}

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const aFechaLocal = (f) => {
  const [y, m, d] = String(f).split('-').map(Number);
  return new Date(y, m - 1, d);
};
// Spec 090: un día con solo ánimo o sueño no cuenta como registro del resumen.
const tieneRegistro = (e) =>
  Boolean(e) &&
  (e.hasWorkout || e.isRestDay || num(e.comidasCount) > 0 || num(e.aguaMl) > 0 || num(e.minutosEstudio) > 0);
const tieneCheckin = (c) => Boolean(c) && typeof c === 'object' && (Number.isInteger(c.animo) || num(c.suenoHoras) > 0);

/**
 * Spec 254 (CA-3): días previos a hoy desde el primer registro (resumen o check-in), de 0 a 7.
 * Sin registros previos, 0 (primer día con la app).
 */
function calcularDiasUso(fechaHoy, resumenAnual, checkins) {
  if (!RE_FECHA.test(String(fechaHoy))) return 0;
  const previas = [
    ...Object.keys(resumenAnual || {}).filter((f) => tieneRegistro(resumenAnual[f])),
    ...Object.keys(checkins || {}).filter((f) => tieneCheckin(checkins[f])),
  ].filter((f) => RE_FECHA.test(f) && f < fechaHoy);
  if (previas.length === 0) return 0;
  const primera = previas.reduce((min, f) => (f < min ? f : min));
  const dias = Math.round((aFechaLocal(fechaHoy) - aFechaLocal(primera)) / 86400000);
  return Math.max(0, Math.min(7, dias));
}

// Spec 254 (CA-4): área del consejo → área de `preferenciaAreas` (el sueño se llama `descanso` aquí).
const AREA_PREFERENCIA = { entreno: 'entreno', comida: 'comida', agua: 'agua', estudio: 'estudio', descanso: 'sueno' };

/** Las 7 fechas locales anteriores a `fechaHoy` (sin incluirla), de la más reciente a la más antigua. */
export function fechasPrevias(fechaHoy, dias = 7) {
  const [y, m, d] = String(fechaHoy).split('-').map(Number);
  if (!y || !m || !d) return [];
  return Array.from({ length: dias }, (_, i) => obtenerFechaLocal(new Date(y, m - 1, d - (i + 1))));
}

/**
 * Agregados de los 7 días previos + lo de hoy + metas (RF-4).
 * `hayDatos` es false si no hay nada registrado en la ventana ni hoy: entonces no se pide consejo.
 */
export function construirContextoConsejo({
  fechaHoy,
  resumenAnual = {},
  hoy = {},
  metas = {},
  perfil = {},
  hora = 12,
  areas,
  checkinHoy,
  checkins,
  comidasHoy,
  metaCuenta = 'entreno',
} = {}) {
  // Spec 263 (CA-7): lo que cuenta la meta semanal; cualquier otro valor (también `null` mientras carga) es entreno.
  const cuenta = metaCuenta === 'estudio' || metaCuenta === 'cualquiera' ? metaCuenta : 'entreno';
  const fechas = fechasPrevias(fechaHoy);
  // Spec 254 (CA-4): sin `areas`, todas activas (como antes).
  const activa = (area) => !Array.isArray(areas) || areas.includes(area);
  let sumaSueno = 0;
  let diasSueno = 0;
  let sumaAnimo = 0;
  let diasAnimo = 0;
  let diasEntreno = 0;
  let diasDescanso = 0;
  let comidas = 0;
  let kcal = 0;
  let diasConComida = 0;
  let agua = 0;
  let diasConAgua = 0;
  let diasEstudio = 0;
  let minutosEstudio = 0;
  let diasConRegistro = 0;

  fechas.forEach((f) => {
    const e = resumenAnual?.[f];
    if (!e) return;
    // Spec 090: un día con solo ánimo o sueño no cuenta.
    if (tieneRegistro(e)) {
      diasConRegistro += 1;
    }
    if (num(e.suenoHoras) > 0) {
      diasSueno += 1;
      sumaSueno += num(e.suenoHoras);
    }
    if (Number.isInteger(e.animo)) {
      diasAnimo += 1;
      sumaAnimo += e.animo;
    }
    if (e.hasWorkout) diasEntreno += 1;
    else if (e.isRestDay) diasDescanso += 1;
    if (num(e.comidasCount) > 0) {
      diasConComida += 1;
      comidas += num(e.comidasCount);
      kcal += num(e.calorias);
    }
    if (num(e.aguaMl) > 0) {
      diasConAgua += 1;
      agua += num(e.aguaMl);
    }
    if (num(e.minutosEstudio) > 0) {
      diasEstudio += 1;
      minutosEstudio += num(e.minutosEstudio);
    }
  });

  const deHoy = {
    ejercicios: Math.round(num(hoy.ejercicios)),
    kcal: Math.round(num(hoy.kcal)),
    proteinas: Math.round(num(hoy.proteinas)),
    aguaMl: Math.round(num(hoy.aguaMl)),
    minutosEstudio: Math.round(num(hoy.minutosEstudio)),
  };
  const hayHoy = Object.values(deHoy).some((v) => v > 0);
  // Spec 254 (CA-4): sueño y ánimo de hoy y media de la semana, solo con su área activa.
  const sueno = activa('sueno')
    ? {
        hoy: num(checkinHoy?.suenoHoras) > 0 ? redondear1(num(checkinHoy.suenoHoras)) : null,
        media: diasSueno ? redondear1(sumaSueno / diasSueno) : null,
        dias: diasSueno,
      }
    : null;
  const animo = activa('animo')
    ? {
        hoy: Number.isInteger(checkinHoy?.animo) ? checkinHoy.animo : null,
        media: diasAnimo ? redondear1(sumaAnimo / diasAnimo) : null,
        dias: diasAnimo,
      }
    : null;
  const horaLocal = Math.max(0, Math.min(23, Math.trunc(Number(hora)) || 0));
  const metaAgua = positivoONull(metas.agua);
  // Spec 263 (CA-5): el agua va baja si no llega a la mitad de lo esperado a esta hora (sin meta, 0 ml desde las 12).
  let aguaBaja = false;
  if (activa('agua')) {
    aguaBaja = metaAgua
      ? deHoy.aguaMl < (metaAgua * Math.min(1, Math.max(0, (horaLocal - 8) / 12))) / 2
      : deHoy.aguaMl === 0 && horaLocal >= 12;
  }
  // Spec 263 (CA-1): solo cambia si cambia un hito del día (no con las kcal ni con la hora).
  const nivelAgua = deHoy.aguaMl === 0 ? 0 : metaAgua && deHoy.aguaMl >= metaAgua ? 2 : 1;
  const firmaHitos = [
    `e${deHoy.ejercicios > 0 ? 1 : 0}`,
    `c${num(comidasHoy) > 0 ? 1 : 0}`,
    `s${deHoy.minutosEstudio > 0 ? 1 : 0}`,
    `a${nivelAgua}`,
    `an${animo?.hoy != null ? 1 : 0}`,
    `su${sueno?.hoy != null ? 1 : 0}`,
  ].join('|');

  return {
    hayDatos: diasConRegistro > 0 || hayHoy,
    diasUso: calcularDiasUso(fechaHoy, resumenAnual, checkins),
    areasActivas: AREAS_CONSEJO.filter((a) => activa(AREA_PREFERENCIA[a])),
    sueno,
    animo,
    semana: {
      diasConRegistro,
      diasEntreno,
      diasDescanso,
      mediaComidasPorDia: diasConComida ? redondear1(comidas / diasConComida) : 0,
      mediaKcal: diasConComida ? Math.round(kcal / diasConComida) : 0,
      diasConAgua,
      mediaAguaMl: diasConAgua ? Math.round(agua / diasConAgua) : 0,
      diasEstudio,
      minutosEstudio: Math.round(minutosEstudio),
    },
    hoy: deHoy,
    metas: {
      kcal: positivoONull(metas.kcal),
      proteinas: positivoONull(metas.proteinas),
      aguaMl: positivoONull(metas.agua),
      diasEntrenoSemana: cuenta === 'entreno' ? positivoONull(metas.diasSemana) : null,
    },
    metaSemanal: positivoONull(metas.diasSemana),
    metaCuenta: cuenta,
    aguaBaja,
    firmaHitos,
    objetivo: OBJETIVOS_CONSEJO.includes(perfil?.objetivo) ? perfil.objetivo : null,
    hora: horaLocal,
  };
}

const oNoDefinida = (v, unidad = '') => (v === null || v === undefined ? 'sin meta' : `${v}${unidad}`);
// Spec 263 (CA-6): el ánimo en palabras, nunca como número. Spec 264 (CA-5): como frase hecha («te sentiste bien»).
const fraseAnimo = (n) => FRASES_ANIMO_IA[Math.min(5, Math.max(1, Math.round(n))) - 1];

/** Spec 263 (CA-7): la línea de la meta semanal según lo que cuenta; sin línea si su área está apagada. */
function lineaMetaSemanal(c, activa) {
  if (c.metaCuenta === 'estudio') {
    return activa('estudio') && `- Meta semanal: ${c.metaSemanal ? `${c.metaSemanal} días con estudio` : 'sin meta'}`;
  }
  if (c.metaCuenta === 'cualquiera') {
    return `- Meta semanal: ${c.metaSemanal ? `${c.metaSemanal} días con algún registro` : 'sin meta'}`;
  }
  return activa('entreno') && `- Días de entreno por semana: ${oNoDefinida(c.metas.diasEntrenoSemana)}`;
}

/** Spec 263 (CA-5 a CA-8): áreas permitidas, agua al día, ánimo bajo, meta de estudio y descanso sin entreno. */
function reglasSpec263(c, recientes) {
  const areas = Array.isArray(c.areasActivas) ? c.areasActivas : AREAS_CONSEJO;
  const anterior = recientes[0]?.area;
  const permitidas = areas.filter((a) => a !== anterior && !(a === 'agua' && !c.aguaBaja));
  const animoHoy = c.animo?.hoy;
  return [
    permitidas.length > 0 ? `"area" debe ser una de: ${permitidas.join(', ')}.` : null,
    areas.includes('agua') && !c.aguaBaja ? 'El agua va al día para la hora: no la propongas como tema principal.' : null,
    animoHoy === 1 || animoHoy === 2 ? 'Su ánimo de hoy es bajo: tenlo en cuenta y propón algo suave y alcanzable.' : null,
    c.animo ? 'No escribas el ánimo como número.' : null,
    c.animo ? REGLA_ANIMO_CON_PALABRAS : null,
    c.metaCuenta === 'estudio' ? 'Su meta semanal es de estudio: no le pidas que entrene ni que registre un entreno.' : null,
    'Si el área es descanso, "accion" no puede ser entreno.',
  ];
}

/** Spec 313 (CA-2a): con días previos de un área no se habla de su «primer» o «primera» registro. */
function reglaSinPrimeros(s, diasUso, activa) {
  if (diasUso <= 0 || !s) return null;
  const areas = [
    activa('entreno') && s.diasEntreno > 0 && ['entreno', 'su primer entreno'],
    activa('comida') && s.mediaComidasPorDia > 0 && ['comida', 'su primera comida'],
    activa('estudio') && s.diasEstudio > 0 && ['estudio', 'su primera sesión de estudio'],
  ].filter(Boolean);
  if (areas.length === 0) return null;
  const unir = (l, y) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${y} ${l[l.length - 1]}` : l[0]);
  return `Ya registró ${unir(areas.map((a) => a[0]), 'y')} en días anteriores: no hables de ${unir(areas.map((a) => a[1]), 'ni de')}.`;
}

/** Prompt del consejo (RF-4, RF-5). No lleva nombre, clave ni texto libre del usuario. */
export function construirPromptConsejo(c) {
  const s = c.semana;
  // Spec 254 (CA-4): las líneas de un área apagada no se envían (sin `areasActivas`, todas).
  const activa = (area) => !Array.isArray(c.areasActivas) || c.areasActivas.includes(area);
  const lineas = (...l) => l.filter(Boolean).join('\n');
  const diasUso = Number.isInteger(c.diasUso) ? c.diasUso : 7;
  const recientes = Array.isArray(c.recientes) ? c.recientes : [];
  const reglasExtra = [
    diasUso === 0 ? 'Si es su primer día, no hables de retomar ni de días anteriores.' : null,
    Array.isArray(c.areasActivas) && c.areasActivas.length > 0
      ? `Habla solo de estas áreas: ${c.areasActivas.join(', ')}.`
      : null,
    'El botón de agua suma 250 ml: no pidas otra cantidad.',
    'Ten en cuenta lo que ya registró hoy: si ya cumplió algo, no se lo pidas.',
    recientes.length > 0
      ? `No repitas el tema de estos consejos recientes: ${recientes.map((r) => `«${r.titulo}» (${r.area})`).join('; ')}.`
      : null,
    Number(c.metas?.kcal) > 0 && Number(c.hoy?.kcal) >= Number(c.metas.kcal)
      ? 'Hoy ya llegó a su meta de calorías: no le pidas comer más ni registrar más comida.'
      : null,
    reglaSinPrimeros(s, diasUso, activa),
    'La acción que propones es de una sola área y tiene sentido en ella (por ejemplo, entrenar no suma agua).',
    ...reglasSpec263(c, recientes),
  ].filter(Boolean);
  // Spec 254 (revisión, CA-4): la cabecera y el ejemplo de la regla 1 solo nombran áreas activas.
  const conY = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l.join(''));
  const deRegistro = ['entreno', 'comida', 'agua', 'estudio'].filter(activa);
  const ejemplos = [
    ['agua', 'entreno'],
    ['estudio', 'descanso'],
    ['comida', 'entreno'],
    ['agua', 'comida'],
    ['descanso', 'entreno'],
  ]
    .filter((par) => par.every(activa))
    .slice(0, 2)
    .map((par) => par.join(' y '));
  return `Actúa como un entrenador de hábitos sobrio y cercano. Da UN consejo para hoy a partir de estos datos de una app de registro${deRegistro.length ? ` (${conY(deRegistro)})` : ''}.

ÚLTIMOS 7 DÍAS (sin hoy):
${lineas(
  diasUso === 0 ? '- Hoy es su primer día con la app' : `- Días con algún registro: ${s.diasConRegistro} de ${diasUso}`,
  activa('entreno') && `- Días con entreno: ${s.diasEntreno} | Días de descanso marcados: ${s.diasDescanso}`,
  activa('comida') && `- Comidas por día (días con comida): ${s.mediaComidasPorDia} | Kcal medias: ${s.mediaKcal}`,
  activa('agua') && `- Días con agua: ${s.diasConAgua} | Agua media: ${s.mediaAguaMl} ml`,
  activa('estudio') && `- Días con estudio: ${s.diasEstudio} | Minutos de estudio: ${s.minutosEstudio}`,
  c.sueno && `- Sueño medio: ${c.sueno.media ?? 'sin datos'} h (${c.sueno.dias} días con dato)`,
  c.animo &&
    `- Ánimo de la semana: ${c.animo.media != null ? `en general ${fraseAnimo(c.animo.media)}` : 'sin datos'} (${c.animo.dias} días con dato)`
)}

HOY (en curso, hora local ${c.hora}):
${lineas(
  activa('entreno') && `- Ejercicios: ${c.hoy.ejercicios}`,
  activa('comida') && `- Kcal: ${c.hoy.kcal} | Proteína: ${c.hoy.proteinas} g`,
  activa('agua') && `- Agua: ${c.hoy.aguaMl} ml`,
  activa('estudio') && `- Estudio: ${c.hoy.minutosEstudio} min`,
  c.sueno && `- Sueño de anoche: ${c.sueno.hoy ?? 'sin registrar'}${c.sueno.hoy ? ' h' : ''}`,
  c.animo && `- Ánimo de hoy: ${c.animo.hoy != null ? fraseAnimo(c.animo.hoy) : 'sin registrar'}`
)}

METAS:
${lineas(
  activa('comida') && `- Kcal: ${oNoDefinida(c.metas.kcal)} | Proteína: ${oNoDefinida(c.metas.proteinas, ' g')}`,
  activa('agua') && `- Agua: ${oNoDefinida(c.metas.aguaMl, ' ml')}`,
  lineaMetaSemanal(c, activa),
  `- Objetivo: ${etiquetaObjetivo(c.objetivo) || 'sin definir'}`
)}

REGLAS:
1. Un solo consejo concreto y accionable para hoy. Si los datos lo permiten, relaciona al menos dos áreas${ejemplos.length ? ` (por ejemplo, ${ejemplos.join(', o ')})` : ''}.
2. Usa solo los datos de arriba; no inventes cifras. Si hay pocos datos, da un consejo para empezar a registrar.
3. Nada médico ni dietas extremas. Sin emojis. No menciones rachas ni días seguidos. Español neutro, en segunda persona.
4. No aludas a la hora ni al momento del día (nada de «buenos días» ni «esta noche»): el consejo se muestra todo el día.
5. "titulo": máximo ${LARGO_TITULO} caracteres. "consejo": máximo ${LARGO_CONSEJO} caracteres.
6. "area": el área principal del consejo (${AREAS_CONSEJO.join(', ')}).
7. "accion": lo que el usuario puede hacer ahora con un botón (${ACCIONES_VALIDAS.join(', ')}); "semana" abre su resumen del año.
8. ${REGLA_NUMEROS_CON_CIFRAS} ${EJEMPLO_NUMEROS_CON_CIFRAS} ${REGLA_ORTOGRAFIA}
${reglasExtra.map((r, i) => `${i + 9}. ${r}`).join('\n')}

Devuelve solo el objeto JSON del esquema.`;
}

// Spec 281 (CA-3): palabras frecuentes que la IA escribe sin tilde y que no se confunden con otras.
const TILDES_COMUNES = Object.freeze({
  asi: 'así',
  habitos: 'hábitos',
  habito: 'hábito',
  tambien: 'también',
  ademas: 'además',
  despues: 'después',
  dia: 'día',
  dias: 'días',
  energia: 'energía',
  proteina: 'proteína',
  proteinas: 'proteínas',
  sesion: 'sesión',
  hidratacion: 'hidratación',
  musculo: 'músculo',
  musculos: 'músculos',
  rapido: 'rápido',
  facil: 'fácil',
});
// `\b` no ve las letras con tilde: límites con `\p{L}`, como `RE_KG` en `progresionIA.js`.
const RE_TILDES = new RegExp(`(?<![\\p{L}])(?:${Object.keys(TILDES_COMUNES).join('|')})(?![\\p{L}])`, 'giu');
const RE_TOMATE = /(?<![\p{L}])(t)omate(?= (?:un|una|el|la|tu|unos|unas|algo|tiempo)(?![\p{L}]))/giu;

/** «Asi que tomate un descanso» → «Así que tómate un descanso». Solo palabras completas; respeta la mayúscula inicial. */
export function corregirTildesComunes(texto) {
  if (typeof texto !== 'string') return texto;
  return texto
    .replace(RE_TILDES, (palabra) => {
      const conTilde = TILDES_COMUNES[palabra.toLowerCase()];
      return palabra[0] === palabra[0].toUpperCase() ? conTilde[0].toUpperCase() + conTilde.slice(1) : conTilde;
    })
    .replace(RE_TOMATE, (_, t) => `${t}ómate`);
}

/** Valida y normaliza la respuesta (RF-5). Devuelve `null` si no sirve. */
export function validarConsejo(json) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const titulo = recortarTextoIA(corregirTildesComunes(json.titulo), LARGO_TITULO);
  const consejo = recortarTextoIA(corregirTildesComunes(json.consejo), LARGO_CONSEJO);
  const area = AREAS_CONSEJO.includes(json.area) ? json.area : null;
  const accion = ACCIONES_VALIDAS.includes(json.accion) ? json.accion : null;
  if (!titulo || !consejo || !area || !accion) return null;
  return { titulo, consejo, area, accion };
}
