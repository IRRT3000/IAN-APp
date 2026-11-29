/**
 * Un solo peso actual (Spec 106, CA-6).
 */
import { hayPesoRegistrado, pesoActualConocido } from '../src/utils/pesoActual';

const HOY = '2026-11-29';
const AYER = '2026-11-28';
const perfil = { pesoKgActual: 62.5, pesoKgBase: 64 };

describe('pesoActualConocido (CA-6)', () => {
  it('toma el registro más reciente con peso válido', () => {
    const registros = [{ fecha: HOY, pesoKg: null, creadoEn: 3 }, { fecha: AYER, pesoKg: 62.4, creadoEn: 2 }];
    expect(pesoActualConocido(registros, perfil, { hoy: HOY, perfilReal: true })).toBe(62.4);
    expect(pesoActualConocido(registros, perfil, { hoy: HOY, perfilReal: false })).toBe(62.4);
  });

  it('en el mismo día gana el de creadoEn mayor', () => {
    const registros = [{ fecha: HOY, pesoKg: 70, creadoEn: 1 }, { fecha: HOY, pesoKg: 71.26, creadoEn: 5 }];
    expect(pesoActualConocido(registros, perfil, { hoy: HOY, perfilReal: true })).toBe(71.3);
  });

  it('sin registros usa el perfil solo si es real', () => {
    expect(pesoActualConocido([], perfil, { hoy: HOY, perfilReal: true })).toBe(62.5);
    expect(pesoActualConocido([], { pesoKgActual: null, pesoKgBase: 64 }, { hoy: HOY, perfilReal: true })).toBe(64);
    expect(pesoActualConocido([], perfil, { hoy: HOY, perfilReal: false })).toBeNull();
    expect(pesoActualConocido([], perfil, { hoy: HOY })).toBeNull();
    expect(pesoActualConocido(undefined, null, { hoy: HOY, perfilReal: true })).toBeNull();
  });

  it('ignora registros con fecha futura o fuera de rango', () => {
    const registros = [
      { fecha: '2026-12-01', pesoKg: 80, creadoEn: 9 },
      { fecha: HOY, pesoKg: 301, creadoEn: 8 },
      { fecha: AYER, pesoKg: 19.9, creadoEn: 7 },
    ];
    expect(pesoActualConocido(registros, perfil, { hoy: HOY, perfilReal: true })).toBe(62.5);
    expect(hayPesoRegistrado(registros, { hoy: HOY })).toBe(false);
    expect(hayPesoRegistrado([{ fecha: AYER, pesoKg: 300 }], { hoy: HOY })).toBe(true);
  });
});
