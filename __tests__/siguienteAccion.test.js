/**
 * Spec 076 (CA-1): reglas de «Siguiente acción».
 */
import { siguienteAccion } from '../src/utils/siguienteAccion';

const BASE = {
  perfilCompleto: true,
  hayMeta: true,
  ejerciciosHoy: 1,
  diasEntrenadosSemana: 3,
  metaSemanal: 3,
  proteinas: 120,
  metaProteinas: 120,
  aguaMl: 3000,
  metaAgua: 3000,
};

describe('siguienteAccion', () => {
  test('1: sin perfil ni meta, completar perfil (aunque falte todo lo demás)', () => {
    expect(siguienteAccion({ ...BASE, perfilCompleto: false, hayMeta: false, ejerciciosHoy: 0 }, 20).id).toBe('perfil');
    // Con una meta propia no se pide el perfil.
    expect(siguienteAccion({ ...BASE, perfilCompleto: false, hayMeta: true }, 20).id).toBe('al-dia');
  });

  test('2: sin entreno hoy y por debajo de la meta semanal', () => {
    const r = siguienteAccion({ ...BASE, ejerciciosHoy: 0, diasEntrenadosSemana: 1 }, 9);
    expect(r).toMatchObject({ id: 'entreno', accion: { texto: 'Empezar entreno' } });
    expect(r.texto).toBe('Aún no entrenas hoy. Te faltan 2 días esta semana.');
    expect(siguienteAccion({ ...BASE, ejerciciosHoy: 0, diasEntrenadosSemana: 2 }, 9).texto).toContain('falta 1 día');
    // Meta semanal cumplida: no insiste.
    expect(siguienteAccion({ ...BASE, ejerciciosHoy: 0 }, 9).id).toBe('al-dia');
  });

  test('3: proteína desde las 12:00 si va por debajo de la mitad', () => {
    const datos = { ...BASE, proteinas: 40 };
    expect(siguienteAccion(datos, 11).id).toBe('al-dia');
    expect(siguienteAccion(datos, 12)).toMatchObject({ id: 'proteina', texto: 'Te faltan 80 g de proteína hoy.' });
    // Justo en la mitad ya no se sugiere.
    expect(siguienteAccion({ ...BASE, proteinas: 60 }, 14).id).toBe('al-dia');
    // Sin meta de proteína se salta.
    expect(siguienteAccion({ ...datos, metaProteinas: 0 }, 14).id).toBe('al-dia');
  });

  test('4: agua desde las 15:00 si va por debajo de la mitad', () => {
    const datos = { ...BASE, aguaMl: 1000 };
    expect(siguienteAccion(datos, 14).id).toBe('al-dia');
    expect(siguienteAccion(datos, 15)).toMatchObject({ id: 'agua', texto: 'Te faltan 2 L de agua hoy.', accion: { id: 'agua' } });
    expect(siguienteAccion({ ...datos, metaAgua: null }, 18).id).toBe('al-dia');
  });

  test('prioridad: el entreno va antes que la proteína y el agua', () => {
    const r = siguienteAccion({ ...BASE, ejerciciosHoy: 0, diasEntrenadosSemana: 0, proteinas: 0, aguaMl: 0 }, 20);
    expect(r.id).toBe('entreno');
    expect(siguienteAccion({ ...BASE, proteinas: 0, aguaMl: 0 }, 20).id).toBe('proteina');
  });

  test('5: al día', () => {
    expect(siguienteAccion(BASE, 20)).toMatchObject({ id: 'al-dia', accion: { id: 'semana' } });
  });
});
