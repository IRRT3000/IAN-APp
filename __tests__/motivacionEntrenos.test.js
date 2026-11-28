/**
 * Semana de entrenos y racha con descansos (Spec 034, CA-1 y CA-3).
 */
import { fechasEntreno, resumenSemanaEntrenos } from '../src/utils/motivacionEntrenos';
import { rachaDias } from '../src/utils/rachas';

const HOY = '2026-11-28'; // sábado
const e = (fecha) => ({ id: `${fecha}-${Math.random()}`, fecha });

describe('rachaDias con puentes (CA-1)', () => {
  it('un descanso entre dos entrenos une la racha sin sumar', () => {
    expect(rachaDias(['2026-11-26', HOY], HOY, { puentes: ['2026-11-27'] })).toEqual({
      actual: 2,
      mejor: 2,
      ultimaFecha: HOY,
    });
  });

  it('descanso hoy con entreno ayer mantiene la racha', () => {
    expect(rachaDias(['2026-11-26', '2026-11-27'], HOY, { puentes: [HOY] }).actual).toBe(2);
  });

  it('dos días sin entreno ni descanso la rompen', () => {
    expect(rachaDias(['2026-11-25'], HOY, { puentes: [] }).actual).toBe(0);
    expect(rachaDias(['2026-11-24', '2026-11-27'], HOY, { puentes: ['2026-11-25'] })).toEqual({
      actual: 1,
      mejor: 1,
      ultimaFecha: '2026-11-27',
    });
  });

  it('solo puentes dan 0', () => {
    expect(rachaDias([], HOY, { puentes: ['2026-11-27', HOY] })).toEqual({ actual: 0, mejor: 0, ultimaFecha: null });
  });

  it('puente que coincide con actividad, futuro, inválido o puentes que no son lista', () => {
    expect(rachaDias(['2026-11-27', HOY], HOY, { puentes: [HOY, '2026-11-27'] }).actual).toBe(2);
    expect(rachaDias(['2026-11-26'], HOY, { puentes: ['2026-11-27', '2026-11-29', 'x'] }).actual).toBe(1);
    expect(rachaDias(['2026-11-26'], HOY, { puentes: ['2026-02-30'] }).actual).toBe(0);
    expect(rachaDias([HOY], HOY, { puentes: 'no' }).actual).toBe(1);
  });

  it('mejor racha atraviesa varios descansos', () => {
    const r = rachaDias(['2026-11-01', '2026-11-03', '2026-11-05', '2026-11-20'], HOY, {
      puentes: ['2026-11-02', '2026-11-04'],
    });
    expect(r).toEqual({ actual: 0, mejor: 3, ultimaFecha: '2026-11-20' });
  });
});

describe('resumenSemanaEntrenos (CA-3)', () => {
  it('semana de lunes a domingo con hoy y futuros', () => {
    const r = resumenSemanaEntrenos([e('2026-11-23'), e('2026-11-23'), e('2026-11-25'), e('2026-11-22')], HOY, 4);
    expect(r.dias.map((d) => d.fecha)).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);
    expect(r.dias.map((d) => d.inicial).join('')).toBe('LMXJVSD');
    expect(r.dias[5]).toMatchObject({ esHoy: true, futuro: false });
    expect(r.dias[6]).toMatchObject({ esHoy: false, futuro: true });
    expect(r).toMatchObject({ diasEntrenados: 2, meta: 4, restantes: 2, cumplida: false });
  });

  it('meta cumplida y restantes no negativos', () => {
    const r = resumenSemanaEntrenos([e('2026-11-23'), e('2026-11-24'), e(HOY)], HOY, 2);
    expect(r).toMatchObject({ diasEntrenados: 3, restantes: 0, cumplida: true });
  });

  it('ignora entrenos posteriores a hoy y meta inválida da 3', () => {
    const r = resumenSemanaEntrenos([e('2026-11-29'), e(HOY)], HOY, 9);
    expect(r).toMatchObject({ diasEntrenados: 1, meta: 3, restantes: 2 });
    expect(resumenSemanaEntrenos([], HOY, 'x').meta).toBe(3);
  });

  it('hoy en domingo, en lunes y con cambio de mes y de año', () => {
    expect(resumenSemanaEntrenos([], '2026-11-29', 3).dias[6]).toMatchObject({ fecha: '2026-11-29', esHoy: true });
    expect(resumenSemanaEntrenos([], '2026-11-30', 3).dias[0]).toMatchObject({ fecha: '2026-11-30', esHoy: true });
    const finDeAnio = resumenSemanaEntrenos([e('2026-12-31')], '2027-01-01', 3);
    expect(finDeAnio.dias.map((d) => d.fecha)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(finDeAnio.diasEntrenados).toBe(1);
  });

  it('fechasEntreno ignora fechas inválidas', () => {
    expect(fechasEntreno([e(HOY), e(HOY), e('2026-02-30'), { fecha: null }, null])).toEqual([HOY]);
  });
});
