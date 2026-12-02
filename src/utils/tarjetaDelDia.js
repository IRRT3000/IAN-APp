/**
 * Spec 158 (CA-2): la tarjeta del día de Inicio. Lógica pura más una memoria de la sesión por fecha local.
 * Prioridad: regreso > check-in pendiente > semana pasada (lunes y martes) > consejo > descubrimientos.
 * La semana pasada de miércoles a domingo queda al final, solo alcanzable con «Otra».
 */

export const TARJETAS_DEL_DIA = Object.freeze(['regreso', 'checkin', 'semana', 'consejo', 'descubrimientos']);

const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Día de la semana de una fecha local `YYYY-MM-DD` (0 lunes … 6 domingo), o null. Sin `new Date("YYYY-MM-DD")`. */
export function diaSemanaLocal(hoy) {
  const m = FECHA.exec(String(hoy || ''));
  if (!m) return null;
  return (new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay() + 6) % 7;
}

/**
 * Candidatas elegibles en orden de prioridad.
 * @param {{ hoy: string, regreso?: boolean, checkinPendiente?: boolean, semanaPasada?: boolean,
 *   consejo?: boolean, descubrimientos?: boolean }} contexto
 * @returns {string[]}
 */
export function ordenTarjetasDelDia(contexto = {}) {
  const c = contexto || {};
  const dia = diaSemanaLocal(c.hoy);
  const semanaPronto = Boolean(c.semanaPasada) && (dia === 0 || dia === 1);
  const orden = [];
  if (c.regreso) orden.push('regreso');
  if (c.checkinPendiente) orden.push('checkin');
  if (semanaPronto) orden.push('semana');
  if (c.consejo) orden.push('consejo');
  if (c.descubrimientos) orden.push('descubrimientos');
  if (c.semanaPasada && !semanaPronto) orden.push('semana');
  return orden;
}

/** La tarjeta que toca hoy (o null si no hay ninguna). */
export const tarjetaDelDia = (contexto) => ordenTarjetasDelDia(contexto)[0] ?? null;

/**
 * La que se muestra: la elegida si se puede pintar; si no (descartada, sin red…), la siguiente de `orden` (la
 * prioridad del día) que se pueda, dando la vuelta, o la primera de ese orden si la elegida ya no está en él. Así un
 * descarte pasa a la siguiente sin parpadeo. Sin `orden`, el fijo de `TARJETAS_DEL_DIA`.
 * @param {string|null} elegida
 * @param {string[]} disponibles - las que se pueden pintar ahora
 * @param {string[]} [orden]
 */
export function tarjetaVisible(elegida, disponibles = [], orden = TARJETAS_DEL_DIA) {
  if (!elegida) return null;
  if (disponibles.includes(elegida)) return elegida;
  const i = orden.indexOf(elegida);
  if (i < 0) return orden.find((id) => disponibles.includes(id)) ?? null;
  for (let paso = 1; paso <= orden.length; paso += 1) {
    const id = orden[(i + paso) % orden.length];
    if (disponibles.includes(id)) return id;
  }
  return null;
}

/** «Otra»: la siguiente candidata de `orden` después de `actual`, dando la vuelta (null si no hay otra). */
export function siguienteTarjeta(actual, orden = []) {
  const lista = orden.filter((id) => id !== actual);
  if (lista.length === 0) return null;
  const i = orden.indexOf(actual);
  return i < 0 ? lista[0] : orden[(i + 1) % orden.length];
}

// Memoria de la sesión (como `ultimoValorVisto`): la elección se congela por fecha local y no cambia al volver.
const elegidas = new Map();

export const leerTarjetaDelDia = (hoy) => (elegidas.has(hoy) ? elegidas.get(hoy) : undefined);

export const fijarTarjetaDelDia = (hoy, id) => {
  elegidas.set(hoy, id);
};

/** Solo para tests. */
export const limpiarTarjetasDelDia = () => elegidas.clear();
