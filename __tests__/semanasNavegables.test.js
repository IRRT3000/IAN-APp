/**
 * Semanas navegables (Spec 098, CA-1 y CA-11). Lógica pura con HOY fijo.
 * Spec 141: semanas de lunes a domingo (HOY es domingo 29/11/2026).
 */
import fs from 'fs';
import path from 'path';
import {
  diasDeVentana,
  fechaPermitida,
  MAX_SEMANAS_ATRAS,
  semanasAtras,
  textoRango,
  textoRangoLeido,
} from '../src/utils/semanasNavegables';
import { sumarDias } from '../src/utils/tendenciaPeso';

const HOY = '2026-11-29';

describe('CA-1: semanasAtras', () => {
  it('0 en la semana actual, 1 en la anterior; 0 si es futura o inválida', () => {
    expect(semanasAtras(HOY, HOY)).toBe(0);
    expect(semanasAtras('2026-11-23', HOY)).toBe(0);
    expect(semanasAtras('2026-11-22', HOY)).toBe(1);
    expect(semanasAtras('2026-11-30', HOY)).toBe(0);
    expect(semanasAtras('2026-13-01', HOY)).toBe(0);
    expect(semanasAtras(undefined, HOY)).toBe(0);
  });

  it('se acota a 52 semanas', () => {
    expect(MAX_SEMANAS_ATRAS).toBe(52);
    expect(semanasAtras(sumarDias(HOY, -400), HOY)).toBe(52);
  });
});

describe('CA-1: diasDeVentana', () => {
  it('la semana anterior va del 16 al 22 en orden', () => {
    expect(diasDeVentana(HOY, 1)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
    ]);
  });

  it('cruza febrero bien (Spec 141: lunes 23/2 a domingo 1/3)', () => {
    expect(diasDeVentana('2026-03-01', 0)).toEqual([
      '2026-02-23',
      '2026-02-24',
      '2026-02-25',
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
    ]);
  });
});

describe('CA-1: fechaPermitida', () => {
  it('rechaza el futuro, las fechas inválidas y lo anterior al límite', () => {
    expect(fechaPermitida(HOY, HOY)).toBe(true);
    expect(fechaPermitida('2026-11-30', HOY)).toBe(false);
    expect(fechaPermitida('2026-13-01', HOY)).toBe(false);
    const limite = sumarDias(HOY, -(7 * 52 + 6));
    expect(fechaPermitida(limite, HOY)).toBe(true);
    expect(fechaPermitida(sumarDias(limite, -1), HOY)).toBe(false);
  });

  it('Spec 141: con HOY entre semana el límite es el lunes de hace 52 semanas', () => {
    const miercoles = '2026-12-02';
    const limite = sumarDias('2026-11-30', -7 * 52);
    expect(fechaPermitida(limite, miercoles)).toBe(true);
    expect(fechaPermitida(sumarDias(limite, -1), miercoles)).toBe(false);
  });
});

describe('CA-1: textos del rango', () => {
  it('textoRango', () => {
    expect(textoRango(diasDeVentana(HOY, 1), HOY)).toBe('16 – 22 nov');
    expect(textoRango(diasDeVentana('2026-11-01', 0), HOY)).toBe('26 oct – 1 nov');
    expect(textoRango(diasDeVentana('2025-11-22', 0), HOY)).toBe('17 – 23 nov 2025');
    expect(textoRango(diasDeVentana('2026-01-04', 0), HOY)).toBe('29 dic 2025 – 4 ene 2026');
  });

  it('textoRangoLeido', () => {
    expect(textoRangoLeido(diasDeVentana(HOY, 1), HOY)).toBe('Del 16 al 22 de noviembre');
    expect(textoRangoLeido(diasDeVentana('2026-11-01', 0), HOY)).toBe('Del 26 de octubre al 1 de noviembre');
    expect(textoRangoLeido(diasDeVentana('2026-01-04', 0), HOY)).toBe(
      'Del 29 de diciembre de 2025 al 4 de enero de 2026'
    );
  });
});

describe('CA-11: sin conversiones a UTC', () => {
  const archivos = [
    'src/utils/semanasNavegables.js',
    'src/components/SelectorSemanal.jsx',
    'src/components/cambioFisico/ModalAnotarPeso.jsx',
    'src/components/EstadisticasEstudioCard.jsx',
  ];
  it.each(archivos)('%s no usa toISOString ni new Date con texto', (archivo) => {
    const codigo = fs
      .readFileSync(path.join(process.cwd(), archivo), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .map((linea) => linea.replace(/\/\/.*$/, ''))
      .join('\n');
    expect(codigo).not.toMatch(/toISOString/);
    expect(codigo).not.toMatch(/new Date\(['"]/);
  });

  it('el comentario de SelectorSemanal ya no nombra esas cadenas', () => {
    const fuente = fs.readFileSync(path.join(process.cwd(), 'src/components/SelectorSemanal.jsx'), 'utf8');
    expect(fuente).not.toMatch(/toISOString/);
    expect(fuente).not.toMatch(/new Date\(["']/);
  });
});
