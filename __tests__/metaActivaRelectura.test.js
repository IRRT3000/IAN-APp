/** Spec 102: la meta que muestra Inicio se relee al guardarse (p. ej. al «Deshacer» la revisión semanal). */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { useMetaNutricionActiva } from '../src/utils/useMetaNutricionActiva';
import { guardarMetaNutricion } from '../src/services/storage';

const PERFIL = {
  sexo: 'Hombre',
  pesoKgActual: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('pasa de la meta propia a la automática al guardar { modo: auto }, sin volver a montarse', async () => {
  await guardarMetaNutricion({ modo: 'manual', calorias: 2310, proteinas: 128, carbohidratos: 260, grasas: 64 });
  const { result, unmount } = await renderHook(() => useMetaNutricionActiva(PERFIL));
  await act(async () => {});
  expect(result.current).toMatchObject({ modo: 'manual', calorias: 2310 });
  await act(async () => {
    await guardarMetaNutricion({ modo: 'auto' });
  });
  await act(async () => {});
  expect(result.current.modo).toBe('auto');
  expect(result.current.calorias).not.toBe(2310);
  await unmount();
});
