/**
 * Spec 069 (RF-6): datos de metas en el perfil, saneados al cargar y al guardar.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY_PERFIL,
  cargarPerfilUsuario,
  guardarPerfilCompletoUsuario,
  sanearCamposMeta,
} from '../src/services/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('sanearCamposMeta', () => {
  test('acepta valores válidos', () => {
    expect(
      sanearCamposMeta({
        nivelActividad: 'activa',
        diasEntrenoSemana: 0,
        ritmoKgSemana: 0.5,
        preferenciaProteina: 'muy_alta',
        porcentajeGrasa: 18.25,
      })
    ).toEqual({
      nivelActividad: 'activa',
      diasEntrenoSemana: 0,
      ritmoKgSemana: 0.5,
      preferenciaProteina: 'muy_alta',
      porcentajeGrasa: 18.3,
    });
  });

  test('descarta valores inválidos', () => {
    expect(
      sanearCamposMeta({
        nivelActividad: 'atleta',
        diasEntrenoSemana: 8,
        ritmoKgSemana: 1,
        preferenciaProteina: 'mucha',
        porcentajeGrasa: 70,
      })
    ).toEqual({
      nivelActividad: null,
      diasEntrenoSemana: null,
      ritmoKgSemana: null,
      preferenciaProteina: null,
      porcentajeGrasa: null,
    });
    expect(sanearCamposMeta({ diasEntrenoSemana: null, porcentajeGrasa: null }).diasEntrenoSemana).toBeNull();
    expect(sanearCamposMeta({ diasEntrenoSemana: 2.5 }).diasEntrenoSemana).toBeNull();
  });
});

describe('cargar y guardar', () => {
  test('un perfil antiguo carga los campos en null', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify({ nombre: 'Ana', onboardingCompletado: true }));
    const perfil = await cargarPerfilUsuario();
    expect(perfil.nivelActividad).toBeNull();
    expect(perfil.diasEntrenoSemana).toBeNull();
    expect(perfil.preferenciaProteina).toBeNull();
  });

  test('guardar solo los campos de metas conserva el resto y el peso actual', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_PERFIL,
      JSON.stringify({ nombre: 'Ana', pesoKgBase: 70, pesoKgActual: 66.4, onboardingCompletado: true, nivelActividad: 'ligera' })
    );
    const guardado = await guardarPerfilCompletoUsuario({
      diasEntrenoSemana: 5,
      preferenciaProteina: 'alta',
      onboardingCompletado: true,
      actualizarPesoActual: false,
    });
    expect(guardado.onboardingCompletado).toBe(true);
    expect(guardado.nombre).toBe('Ana');
    expect(guardado.pesoKgActual).toBe(66.4);
    expect(guardado.nivelActividad).toBe('ligera');
    expect(guardado.diasEntrenoSemana).toBe(5);
    expect(guardado.preferenciaProteina).toBe('alta');
    const recargado = await cargarPerfilUsuario();
    expect(recargado.diasEntrenoSemana).toBe(5);
    expect(recargado.pesoKgActual).toBe(66.4);
  });
});
