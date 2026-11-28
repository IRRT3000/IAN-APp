/** Spec 087, CA-1: hora habitual y plan de avisos. */
import {
  DIAS_PROGRAMADOS,
  FRASES,
  HORA_POR_DEFECTO,
  PREFIJO_ID,
  horaEfectiva,
  horaHabitual,
  planRecordatorios,
  textoHora,
} from '../src/utils/recordatorios';

const HOY = '2026-11-28';
const en = (fecha, hora) => {
  const [a, m, d] = fecha.split('-').map(Number);
  return { fecha, creadoEn: new Date(a, m - 1, d, hora, 15).getTime() };
};

describe('horaHabitual', () => {
  it('mediana de las horas con 5 registros o más', () => {
    const r = [en('2026-11-28', 18), en('2026-11-27', 19), en('2026-11-26', 21), en('2026-11-25', 7), en('2026-11-24', 20)];
    expect(horaHabitual(r, HOY)).toBe(19);
  });
  it('con número par redondea la media de las dos centrales', () => {
    const r = [18, 19, 20, 21, 12, 23].map((h, i) => en(`2026-11-2${i + 1}`, h));
    // ordenadas: 12 18 19 20 21 23 → (19 + 20) / 2 = 19,5 → 20
    expect(horaHabitual(r, HOY)).toBe(20);
  });
  it('menos de 5 registros, fuera de la ventana o sin datos → 20', () => {
    expect(horaHabitual([en(HOY, 9), en(HOY, 9), en(HOY, 9), en(HOY, 9)], HOY)).toBe(HORA_POR_DEFECTO);
    expect(horaHabitual([1, 2, 3, 4, 5].map(() => en('2026-11-14', 9)), HOY)).toBe(HORA_POR_DEFECTO);
    expect(horaHabitual([1, 2, 3, 4, 5].map(() => en('2026-11-15', 9)), HOY)).toBe(9);
    expect(horaHabitual(null, HOY)).toBe(HORA_POR_DEFECTO);
    expect(horaHabitual([{ fecha: HOY }, { fecha: HOY, creadoEn: 'x' }], HOY)).toBe(HORA_POR_DEFECTO);
  });
  it('acota a 8–22', () => {
    expect(horaHabitual([1, 2, 3, 4, 5].map(() => en(HOY, 6)), HOY)).toBe(8);
    expect(horaHabitual([1, 2, 3, 4, 5].map(() => en(HOY, 23)), HOY)).toBe(22);
  });
  it('horaEfectiva usa la fijada si es válida', () => {
    expect(horaEfectiva(7, [], HOY)).toBe(7);
    expect(horaEfectiva(null, [], HOY)).toBe(20);
    expect(horaEfectiva(30, [], HOY)).toBe(20);
    expect(textoHora(7)).toBe('07:00');
  });
});

describe('planRecordatorios', () => {
  const ahora = new Date(2026, 10, 28, 10, 0);
  it('7 avisos con id y fecha local a la hora en punto', () => {
    const plan = planRecordatorios({ hoy: HOY, ahora, hora: 20, hayActividadHoy: false });
    expect(plan).toHaveLength(DIAS_PROGRAMADOS);
    expect(plan[0].id).toBe(`${PREFIJO_ID}2026-11-28`);
    expect(plan[6].fecha).toBe('2026-12-04');
    expect(plan[3].fechaHora.getFullYear()).toBe(2026);
    expect([plan[3].fechaHora.getMonth(), plan[3].fechaHora.getDate(), plan[3].fechaHora.getHours()]).toEqual([11, 1, 20]);
    plan.forEach((p) => expect(FRASES).toContain(p.cuerpo));
  });
  it('sin aviso hoy si ya hay actividad o la hora pasó', () => {
    expect(planRecordatorios({ hoy: HOY, ahora, hora: 20, hayActividadHoy: true })[0].fecha).toBe('2026-11-29');
    const tarde = new Date(2026, 10, 28, 20, 0);
    const plan = planRecordatorios({ hoy: HOY, ahora: tarde, hora: 20, hayActividadHoy: false });
    expect(plan).toHaveLength(DIAS_PROGRAMADOS - 1);
    expect(plan[0].fecha).toBe('2026-11-29');
  });
  it('la misma fecha siempre tiene la misma frase', () => {
    const a = planRecordatorios({ hoy: HOY, ahora, hora: 20, hayActividadHoy: false });
    const b = planRecordatorios({ hoy: '2026-11-29', ahora, hora: 9, hayActividadHoy: false });
    expect(b[0].cuerpo).toBe(a[1].cuerpo);
  });
  it('entradas inválidas → sin avisos', () => {
    expect(planRecordatorios({ hoy: 'x', ahora, hora: 20 })).toEqual([]);
    expect(planRecordatorios({ hoy: HOY, ahora: null, hora: 20 })).toEqual([]);
    expect(planRecordatorios({ hoy: HOY, ahora, hora: 3 })).toEqual([]);
  });
});
