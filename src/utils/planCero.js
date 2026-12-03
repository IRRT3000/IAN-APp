/**
 * Plan «Empiezo de cero» (Spec 125): lógica pura, sin AsyncStorage ni objetos Date (fechas locales `YYYY-MM-DD`).
 * La semana sale de la fecha de inicio; la sesión que toca (A o B) alterna según las sesiones terminadas, y la
 * rutina del día tiene la forma de las rutinas de la Spec 101 (pasa `esRutinaValida`) con `plan: true` en cada
 * ejercicio y `segundos: true` en los que se cuentan en segundos.
 */
import { CATALOGO_EJERCICIOS_BASE } from '../constants/catalogoEjercicios';
import { IDS_PLANES_CERO, PROGRESION, SEMANAS_PLAN, planCeroPorId } from '../constants/planesCero';
import { esFechaValida } from './dateUtilsLocal';
import { diasEntre } from './tendenciaPeso';

export const PREFIJO_RUTINA_PLAN = 'cero-';
export const PLAN_TERMINADO = 'terminado';
const MAX_SESIONES = 1000;

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const resolverPlan = (plan) => (typeof plan === 'string' ? planCeroPorId(plan) : plan ?? null);

/** 1 el día de inicio (y antes), +1 cada 7 días; `'terminado'` del día 43 en adelante. */
export function semanaDelPlan(inicio, hoy) {
  if (!esFechaValida(inicio) || !esFechaValida(hoy)) return 1;
  const dias = diasEntre(inicio, hoy);
  if (dias < 0) return 1;
  const semana = 1 + Math.floor(dias / 7);
  return semana > SEMANAS_PLAN ? PLAN_TERMINADO : semana;
}

/** 'A' con un número par de sesiones hechas y 'B' con uno impar; un plan de una sola sesión siempre 'A'. */
export function sesionQueToca(plan, sesionesHechas) {
  const p = resolverPlan(plan);
  if (!p?.sesiones?.B) return 'A';
  const n = Number.isInteger(sesionesHechas) && sesionesHechas >= 0 ? sesionesHechas : 0;
  return n % 2 === 0 ? 'A' : 'B';
}

/** Series, reps y segundos de la semana (de la tabla `PROGRESION`). */
export function progresionDeSemana(semana) {
  const s = Number.isInteger(semana) ? Math.min(Math.max(semana, 1), SEMANAS_PLAN) : 1;
  return [...PROGRESION].reverse().find((p) => p.desde <= s) ?? PROGRESION[0];
}

/** Minutos de caminata de la semana (solo el plan con caminata) o null. */
export function minutosCaminata(plan, semana) {
  const p = resolverPlan(plan);
  const lista = p?.caminata?.minutosPorSemana;
  if (!Array.isArray(lista) || !Number.isInteger(semana) || semana < 1) return null;
  return lista[Math.min(semana, lista.length) - 1] ?? null;
}

const entraEnSemana = (item, semana) =>
  (item.desdeSemana === undefined || semana >= item.desdeSemana) &&
  (item.hastaSemana === undefined || semana <= item.hastaSemana);

/** Id de la rutina del día: «cero-casa-A-s3». */
export const idRutinaDelDia = (planId, sesion, semana) => `${planId}-${sesion}-s${semana}`;

/**
 * Rutina del día `{ id, nombre, ejercicios, creadoEn: 0, actualizadoEn: 0 }` o null (plan desconocido o terminado).
 * @param {object|string} plan
 * @param {{ semana: number, sesionesHechas: number }} estado
 */
export function rutinaDelDia(plan, { semana, sesionesHechas } = {}) {
  const p = resolverPlan(plan);
  if (!p || !Number.isInteger(semana) || semana < 1 || semana > SEMANAS_PLAN) return null;
  const sesion = sesionQueToca(p, sesionesHechas);
  const { series, reps, segundos } = progresionDeSemana(semana);
  const ejercicios = (p.sesiones[sesion] ?? [])
    .filter((item) => entraEnSemana(item, semana))
    .map((item) => {
      const base = CATALOGO_EJERCICIOS_BASE.find((e) => e.id === item.idCatalogo);
      if (!base) return null;
      return {
        ejercicio: base.nombre,
        grupoMuscular: base.grupoMuscular,
        implemento: base.implemento,
        series,
        repeticiones: item.segundos ? segundos : reps,
        plan: true,
        ...(item.segundos ? { segundos: true } : {}),
      };
    })
    .filter(Boolean);
  const nombre = p.sesiones.B
    ? `${p.nombreCorto} · Sesión ${sesion} · Semana ${semana}`
    : `${p.nombreCorto} · Semana ${semana}`;
  return { id: idRutinaDelDia(p.id, sesion, semana), nombre, ejercicios, creadoEn: 0, actualizadoEn: 0 };
}

/** ¿El id es de una rutina de un plan «Empiezo de cero»? */
export const esRutinaDePlan = (id) => typeof id === 'string' && id.startsWith(PREFIJO_RUTINA_PLAN);

/** Estado guardado `{ planId, inicio, sesionesHechas, ultimaFecha }`. */
export function esEstadoPlanValido(e) {
  return (
    esObjeto(e) &&
    IDS_PLANES_CERO.includes(e.planId) &&
    esFechaValida(e.inicio) &&
    Number.isInteger(e.sesionesHechas) &&
    e.sesionesHechas >= 0 &&
    e.sesionesHechas <= MAX_SESIONES &&
    (e.ultimaFecha === null || esFechaValida(e.ultimaFecha))
  );
}

/**
 * Lo que muestra la tarjeta del plan activo para `hoy`: `{ plan, semana, terminado, sesion, rutina, minutos,
 * hechaHoy, descansoHoy, semanasRestantes }` o null sin estado válido. `descansoHoy` (Spec 278): la última sesión
 * fue ayer y hoy no se hizo ninguna.
 */
export function resumenPlan(estado, hoy) {
  if (!esEstadoPlanValido(estado)) return null;
  const plan = planCeroPorId(estado.planId);
  const semana = semanaDelPlan(estado.inicio, hoy);
  const terminado = semana === PLAN_TERMINADO;
  const sesion = sesionQueToca(plan, estado.sesionesHechas);
  const hechaHoy = estado.ultimaFecha === hoy;
  return {
    plan,
    semana,
    terminado,
    sesion,
    rutina: terminado ? null : rutinaDelDia(plan, { semana, sesionesHechas: estado.sesionesHechas }),
    minutos: terminado ? null : minutosCaminata(plan, semana),
    hechaHoy,
    descansoHoy: !hechaHoy && estado.ultimaFecha !== null && diasEntre(estado.ultimaFecha, hoy) === 1,
    sesionesHechas: estado.sesionesHechas,
    semanasRestantes: terminado ? 0 : SEMANAS_PLAN - semana,
  };
}

/** ¿El plan tiene algún ejercicio que se cuenta en segundos (las planchas)? */
export function tieneEjerciciosEnSegundos(plan) {
  const p = resolverPlan(plan);
  return Object.values(p?.sesiones ?? {}).some((lista) => Array.isArray(lista) && lista.some((item) => item?.segundos));
}

/**
 * «Semanas 1 y 2: 2 × 10 (planchas: 20 s)»… para «Cómo va». Spec 134 (E4): con un plan, el texto de las planchas
 * solo sale si el plan las tiene («Semanas 1 y 2: 2 × 10»); sin argumento, como siempre.
 */
export function lineasProgresion(plan) {
  const conPlanchas = plan === undefined || tieneEjerciciosEnSegundos(plan);
  return PROGRESION.map((p, i) => {
    const hasta = (PROGRESION[i + 1]?.desde ?? SEMANAS_PLAN + 1) - 1;
    const planchas = conPlanchas ? ` (planchas: ${p.segundos} s)` : '';
    return `Semanas ${p.desde} y ${hasta}: ${p.series} × ${p.reps}${planchas}`;
  });
}

/**
 * Spec 134 (E4): fila de la caminata para «Ver ejercicios»: «Caminata: 10 min (sube hasta 20 min)», o null si el
 * plan no tiene caminata.
 */
export function textoCaminataPlan(plan) {
  const lista = resolverPlan(plan)?.caminata?.minutosPorSemana;
  const minutos = Array.isArray(lista) ? lista.filter((m) => Number.isInteger(m) && m > 0) : [];
  if (minutos.length === 0) return null;
  const primera = minutos[0];
  const maximo = Math.max(...minutos);
  return maximo > primera ? `Caminata: ${primera} min (sube hasta ${maximo} min)` : `Caminata: ${primera} min`;
}
