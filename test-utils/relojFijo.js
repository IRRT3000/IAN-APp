/**
 * Spec 141: fija solo `Date` (los temporizadores siguen reales) durante cada prueba del `describe` donde se llama.
 * La tira de días va de lunes a domingo, así que las pruebas con «ayer» o «hace N días» necesitan un día fijo de la
 * semana: con el reloj real un lunes, ayer cae en la semana anterior.
 */
const NO_FALSEAR = [
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'setImmediate',
  'clearImmediate',
  'nextTick',
  'queueMicrotask',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'requestIdleCallback',
  'cancelIdleCallback',
  'hrtime',
  'performance',
];

export function usarRelojFijo(anio, mes, dia) {
  beforeEach(() => jest.useFakeTimers({ now: new Date(anio, mes, dia, 12), doNotFake: NO_FALSEAR }));
  afterEach(() => jest.useRealTimers());
}

/** Miércoles 2/12/2026: ayer (martes) y anteayer siguen en la misma semana. */
export const usarMiercoles = () => usarRelojFijo(2026, 11, 2);
/** Domingo 29/11/2026: los 6 días anteriores están en la misma semana. */
export const usarDomingo = () => usarRelojFijo(2026, 10, 29);
