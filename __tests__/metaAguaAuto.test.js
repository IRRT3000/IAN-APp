/**
 * Spec 073 (CA-1): meta de agua automática según el perfil.
 */
import { calcularMetaAgua, resolverMetaAgua } from '../src/utils/metaNutricional';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const PERFIL = { pesoKgActual: 80, diasEntrenoSemana: 4, nivelActividad: 'ligera' };

describe('resolverMetaAgua', () => {
  // Spec 257 (CA-3): 30 ml/kg (antes 35).
  test('null → la calculada con el perfil', () => {
    expect(resolverMetaAgua(null, PERFIL)).toBe(calcularMetaAgua(PERFIL));
    expect(resolverMetaAgua(null, PERFIL)).toBe(2500);
  });
  test('una meta propia válida se respeta', () => {
    expect(resolverMetaAgua(2500, PERFIL)).toBe(2500);
  });
  test('un valor inválido → la calculada', () => {
    expect(resolverMetaAgua(2200, PERFIL)).toBe(2500);
    expect(resolverMetaAgua(undefined, PERFIL)).toBe(2500);
  });
  test('la automática sigue al peso', () => {
    expect(resolverMetaAgua(null, { ...PERFIL, pesoKgActual: 55 })).toBe(2000);
    expect(resolverMetaAgua(null, { ...PERFIL, pesoKgActual: 95 })).toBe(3000);
  });
});
