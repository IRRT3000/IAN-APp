/**
 * Mensaje de regreso tras días sin actividad (Spec 082, CA-4). Se movió aquí desde las pruebas de rachas (Spec 099, CA-8).
 */
import { diasSinActividad, hayActividad } from '../src/utils/actividadDias';
import { siguienteAccion } from '../src/utils/siguienteAccion';

const HOY = '2026-11-28';

describe('regreso (CA-4)', () => {
  const dia = (extra) => ({ entrenamientos: [], comidasCount: 0, aguaMl: 0, minutosEstudio: 0, ...extra });

  it('diasSinActividad', () => {
    expect(diasSinActividad({}, HOY)).toBeNull();
    expect(diasSinActividad({ '2026-11-25': dia({ comidasCount: 2 }) }, HOY)).toBe(3);
    expect(diasSinActividad({ '2026-11-27': dia({ aguaMl: 250 }) }, HOY)).toBe(1);
    // Hoy y fechas futuras no cuentan; un descanso solo tampoco.
    expect(diasSinActividad({ [HOY]: dia({ aguaMl: 250 }), '2026-12-01': dia({ aguaMl: 1 }) }, HOY)).toBeNull();
    expect(hayActividad({ ...dia(), isRestDay: true })).toBe(false);
  });

  const BASE = {
    perfilCompleto: true,
    hayMeta: true,
    ejerciciosHoy: 0,
    diasEntrenadosSemana: 0,
    metaSemanal: 3,
    proteinas: 0,
    metaProteinas: 120,
    aguaMl: 0,
    metaAgua: 3000,
  };

  it('sale con 3 días o más sin nada y nada hoy', () => {
    const r = siguienteAccion({ ...BASE, hoyHayActividad: false, diasSinActividad: 3 }, 10);
    expect(r).toMatchObject({ id: 'regreso', accion: { id: 'agua', texto: '+ 250 ml' } });
    expect(r.texto).not.toMatch(/perd|romp/i);
    expect(r.texto).not.toMatch(/racha/i);
  });

  it('no sale con algo hoy, con 2 días o sin historial; el perfil sigue ganando', () => {
    expect(siguienteAccion({ ...BASE, hoyHayActividad: true, diasSinActividad: 5 }, 10).id).not.toBe('regreso');
    expect(siguienteAccion({ ...BASE, hoyHayActividad: false, diasSinActividad: 2 }, 10).id).not.toBe('regreso');
    expect(siguienteAccion({ ...BASE, hoyHayActividad: false, diasSinActividad: null }, 10).id).not.toBe('regreso');
    expect(
      siguienteAccion({ ...BASE, perfilCompleto: false, hayMeta: false, hoyHayActividad: false, diasSinActividad: 9 }, 10)
        .id
    ).toBe('perfil');
  });
});
