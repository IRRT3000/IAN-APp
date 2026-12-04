/**
 * Recordatorios por hábito (Spec 118). Lógica pura: forma de la configuración, saneo, plan de avisos y recorte al
 * límite de iOS. Fechas locales YYYY-MM-DD; `fechaHora` se arma con componentes locales, nunca desde texto.
 */
import { esFechaValida } from './dateUtilsLocal';
import { fraseDe } from './recordatorios';
import { sumarDias } from './tendenciaPeso';
import { ICONOS } from '../theme/iconos';

export const PREFIJO_ID_HABITO = 'ixn-habito-';
/** Tope total de avisos pendientes (iOS admite 64; se deja margen). Cuenta también el recordatorio general. */
export const LIMITE_AVISOS = 60;
export const DIAS_PLAN_HABITOS = 7;
/** «Hacer el respaldo» no avisa hasta 6 días después del último respaldo (hoy incluido). */
export const DIAS_RESPALDO_RECIENTE = 6;
export const HORA_HABITO_MIN = 6;
export const HORA_HABITO_MAX = 23;
export const MINUTOS_VALIDOS = [0, 15, 30, 45];
/** Convención de `getDay()`: 0 = domingo. */
export const TODOS_LOS_DIAS = [0, 1, 2, 3, 4, 5, 6];

/** Lista cerrada: el orden es el de la pantalla y el del recorte (se recorta en orden inverso). */
export const HABITOS = Object.freeze([
  {
    id: 'agua',
    etiqueta: 'Agua',
    icono: 'droplet',
    horasMax: 3,
    horasPorDefecto: [{ h: 11, m: 0 }],
    diasPorDefecto: TODOS_LOS_DIAS,
    frases: ['¿Un vaso de agua?', 'Un poco de agua te sentaría bien.', '¿Te sirves un vaso de agua?'],
  },
  {
    id: 'peso',
    etiqueta: 'Pesarme',
    icono: 'trending-down',
    horasMax: 1,
    horasPorDefecto: [{ h: 20, m: 0 }],
    diasPorDefecto: TODOS_LOS_DIAS,
    frases: ['¿Te pesas hoy?', 'Si te viene bien, anota tu peso.', 'Un momento para la báscula, si quieres.'],
  },
  {
    id: 'comida',
    etiqueta: 'Comida',
    icono: 'coffee',
    horasMax: 1,
    horasPorDefecto: [{ h: 20, m: 0 }],
    diasPorDefecto: TODOS_LOS_DIAS,
    frases: ['¿Anotas lo que comiste?', 'Si comiste algo, puedes anotarlo.', 'Un registro de comida rápido, si te apetece.'],
  },
  {
    id: 'estudio',
    etiqueta: 'Estudio',
    icono: 'book-open',
    horasMax: 1,
    horasPorDefecto: [{ h: 20, m: 0 }],
    diasPorDefecto: TODOS_LOS_DIAS,
    frases: ['¿Unos minutos de estudio?', 'Si estudiaste, puedes anotarlo.', 'Un rato de estudio cuenta, aunque sea corto.'],
  },
  {
    id: 'animo',
    etiqueta: 'Ánimo y sueño',
    icono: 'moon',
    horasMax: 1,
    horasPorDefecto: [{ h: 20, m: 0 }],
    diasPorDefecto: TODOS_LOS_DIAS,
    frases: ['¿Cómo dormiste?', '¿Cómo te sientes hoy?', 'Un check-in rápido de ánimo y sueño.'],
  },
  {
    id: 'entreno',
    etiqueta: 'Entrenar o caminar',
    icono: ICONOS.entreno,
    horasMax: 1,
    horasPorDefecto: [{ h: 20, m: 0 }],
    diasPorDefecto: TODOS_LOS_DIAS,
    frases: ['¿Te mueves un rato hoy?', 'Una caminata también cuenta.', 'Si entrenaste o caminaste, puedes anotarlo.'],
  },
  {
    id: 'respaldo',
    etiqueta: 'Hacer el respaldo',
    icono: 'save',
    horasMax: 1,
    horasPorDefecto: [{ h: 20, m: 0 }],
    diasPorDefecto: [0],
    frases: ['¿Haces un respaldo de tus datos?', 'Un respaldo rápido guarda tu progreso.', 'Buen momento para un respaldo.'],
  },
]);

export const IDS_HABITOS = HABITOS.map((h) => h.id);
const habitoPorId = (id) => HABITOS.find((h) => h.id === id) ?? null;
const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export const esHoraHabitoValida = (hora) =>
  esObjeto(hora) &&
  Number.isInteger(hora.h) &&
  hora.h >= HORA_HABITO_MIN &&
  hora.h <= HORA_HABITO_MAX &&
  MINUTOS_VALIDOS.includes(hora.m);

/** «10:15». */
export const textoHoraHabito = ({ h, m }) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const hhmm = ({ h, m }) => `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}`;
const minutosDe = ({ h, m }) => h * 60 + m;

/** Configuración por defecto de un hábito (apagado). */
export const configHabitoPorDefecto = (id) => {
  const habito = habitoPorId(id);
  if (!habito) return null;
  return { activo: false, horas: habito.horasPorDefecto.map((x) => ({ ...x })), dias: [...habito.diasPorDefecto] };
};

/** Toda la configuración por defecto, con los 7 hábitos apagados. */
export const configHabitosPorDefecto = () => Object.fromEntries(IDS_HABITOS.map((id) => [id, configHabitoPorDefecto(id)]));

/** ¿`valor` es una configuración exacta y válida del hábito `id` (sin repetidas ni sobrantes)? */
export function configHabitoValida(id, valor) {
  const habito = habitoPorId(id);
  if (!habito || !esObjeto(valor) || typeof valor.activo !== 'boolean') return false;
  const { horas, dias } = valor;
  if (!Array.isArray(horas) || horas.length < 1 || horas.length > habito.horasMax) return false;
  if (!horas.every(esHoraHabitoValida)) return false;
  if (new Set(horas.map(hhmm)).size !== horas.length) return false;
  if (!Array.isArray(dias) || dias.length < 1 || dias.length > 7) return false;
  if (!dias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) return false;
  return new Set(dias).size === dias.length;
}

const sanearHabito = (id, valor) => {
  const habito = habitoPorId(id);
  const base = configHabitoPorDefecto(id);
  if (!esObjeto(valor)) return base;
  const vistas = new Set();
  const horas = (Array.isArray(valor.horas) ? valor.horas : [])
    .filter(esHoraHabitoValida)
    .map(({ h, m }) => ({ h, m }))
    .filter((x) => {
      const k = hhmm(x);
      if (vistas.has(k)) return false;
      vistas.add(k);
      return true;
    })
    .sort((a, b) => minutosDe(a) - minutosDe(b))
    .slice(0, habito.horasMax);
  const dias = [...new Set((Array.isArray(valor.dias) ? valor.dias : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(
    (a, b) => a - b
  );
  return {
    activo: valor.activo === true,
    horas: horas.length ? horas : base.horas,
    dias: dias.length ? dias : base.dias,
  };
};

/**
 * Configuración completa y saneada: solo los hábitos de `HABITOS` (nada de `__proto__` ni claves ajenas), horas de
 * 6:00 a 23:45 en pasos de 15, agua con 1–3 horas sin repetir y los demás con 1, días 0–6 sin repetir y nunca vacíos.
 */
export function sanearConfigHabitos(valor) {
  const origen = esObjeto(valor) ? valor : {};
  return Object.fromEntries(IDS_HABITOS.map((id) => [id, sanearHabito(id, tiene(origen, id) ? origen[id] : undefined)]));
}

export const hayHabitoActivo = (config) => esObjeto(config) && IDS_HABITOS.some((id) => config[id]?.activo === true);

const diaSemanaDe = (fecha) => {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d).getDay();
};

/**
 * Avisos de los hábitos activos de hoy y los 6 días siguientes. Hoy se omite si el hábito ya está hecho
 * (`hechoHoy[id]`) y cada hora de hoy que ya pasó. «Hacer el respaldo» se salta además TODOS los días hasta
 * `ultimoRespaldo` + 6 (no solo hoy).
 * @returns {Array<{ id: string, habito: string, fecha: string, fechaHora: Date, cuerpo: string }>}
 */
export function planHabitos({ hoy, ahora, config, hechoHoy = {}, ultimoRespaldo = null }) {
  if (!esFechaValida(String(hoy ?? '')) || !(ahora instanceof Date)) return [];
  const saneada = sanearConfigHabitos(config);
  const respaldoCubreHasta = esFechaValida(String(ultimoRespaldo ?? '')) ? sumarDias(ultimoRespaldo, DIAS_RESPALDO_RECIENTE) : null;
  const plan = [];
  for (let i = 0; i < DIAS_PLAN_HABITOS; i += 1) {
    const fecha = sumarDias(hoy, i);
    const [a, m, d] = fecha.split('-').map(Number);
    const diaSemana = diaSemanaDe(fecha);
    HABITOS.forEach((habito) => {
      const conf = saneada[habito.id];
      if (!conf.activo || !conf.dias.includes(diaSemana)) return;
      if (i === 0 && hechoHoy?.[habito.id] === true) return;
      if (habito.id === 'respaldo' && respaldoCubreHasta && fecha <= respaldoCubreHasta) return;
      conf.horas.forEach((hora) => {
        const fechaHora = new Date(a, m - 1, d, hora.h, hora.m, 0, 0);
        if (fechaHora <= ahora) return;
        plan.push({
          id: `${PREFIJO_ID_HABITO}${habito.id}-${fecha}-${hhmm(hora)}`,
          habito: habito.id,
          fecha,
          fechaHora,
          cuerpo: fraseDe(fecha, habito.frases),
        });
      });
    });
  }
  return plan;
}

const ordenHabito = (id) => IDS_HABITOS.indexOf(id);

/**
 * Deja el total (general + hábitos) en `limite` o menos. Se quita primero el día más lejano y, dentro de un día,
 * primero los hábitos en orden inverso de `HABITOS` (la hora más tardía antes) y al final el general. Hoy y mañana
 * nunca se recortan. `hoy` fija qué días se protegen; sin él, la fecha más temprana del plan.
 * @returns {{ general: Array, habitos: Array }}
 */
export function recortarAlLimite(planGeneral, planDeHabitos, limite = LIMITE_AVISOS, hoy) {
  const general = Array.isArray(planGeneral) ? planGeneral : [];
  const habitos = Array.isArray(planDeHabitos) ? planDeHabitos : [];
  if (general.length + habitos.length <= limite) return { general, habitos };
  const fechas = [...general, ...habitos].map((a) => a.fecha).filter((f) => esFechaValida(String(f ?? '')));
  const base = esFechaValida(String(hoy ?? '')) ? hoy : [...fechas].sort()[0];
  const protegidaHasta = base ? sumarDias(base, 1) : null;
  // Candidatos a quitar, del primero que sale al último.
  const candidatos = [
    ...general.map((a) => ({ aviso: a, tipo: 1, orden: 0 })),
    ...habitos.map((a) => ({ aviso: a, tipo: 0, orden: ordenHabito(a.habito) })),
  ]
    .filter(({ aviso }) => !protegidaHasta || String(aviso.fecha) > protegidaHasta)
    .sort((x, y) => {
      if (x.aviso.fecha !== y.aviso.fecha) return x.aviso.fecha < y.aviso.fecha ? 1 : -1; // más lejano primero
      if (x.tipo !== y.tipo) return x.tipo - y.tipo; // hábitos antes que el general
      if (x.orden !== y.orden) return y.orden - x.orden; // orden inverso de HABITOS
      return Number(y.aviso.fechaHora) - Number(x.aviso.fechaHora); // la hora más tardía antes
    });
  const sobran = general.length + habitos.length - limite;
  const fuera = new Set(candidatos.slice(0, sobran).map((c) => c.aviso));
  return { general: general.filter((a) => !fuera.has(a)), habitos: habitos.filter((a) => !fuera.has(a)) };
}
