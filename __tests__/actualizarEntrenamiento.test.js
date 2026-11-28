/**
 * Editar un ejercicio guardado (Spec 031, CA-1).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY,
  actualizarEntrenamiento,
  cargarEntrenamientos,
  guardarEntrenamiento,
} from '../src/services/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

const semilla = async () => {
  await guardarEntrenamiento({ ejercicio: 'Remo', grupoMuscular: 'Espalda', implemento: 'Barra', fecha: '2026-11-28', seriesDetalle: [{ serie: 1, peso: 50, repeticiones: 10 }] });
  return guardarEntrenamiento({ ejercicio: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra', fecha: '2026-11-28', seriesDetalle: [{ serie: 1, peso: 600, repeticiones: 10 }] });
};

describe('actualizarEntrenamiento', () => {
  it('conserva los campos fijos y recalcula los agregados', async () => {
    const [press, remo] = await semilla();
    const lista = await actualizarEntrenamiento(press.id, [
      { serie: 1, peso: '60', repeticiones: '10' },
      { serie: 2, peso: 70, repeticiones: 8 },
    ]);
    const editado = lista.find((r) => r.id === press.id);
    expect(editado).toMatchObject({
      id: press.id,
      fecha: press.fecha,
      creadoEn: press.creadoEn,
      ejercicio: 'Press banca',
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      series: 2,
      repeticiones: 18,
      peso: 70,
      pesoMaximo: 70,
      volumenTotal: 1160,
    });
    expect(lista.find((r) => r.id === remo.id)).toEqual(remo);
    expect((await cargarEntrenamientos()).find((r) => r.id === press.id).volumenTotal).toBe(1160);
  });

  it('lanza con id inexistente o sin series', async () => {
    const [press] = await semilla();
    await expect(actualizarEntrenamiento('nope', [{ peso: 1, repeticiones: 1 }])).rejects.toThrow('No se encontró');
    await expect(actualizarEntrenamiento(press.id, [])).rejects.toThrow('al menos 1 serie');
  });

  it('lanza si falla la escritura', async () => {
    const [press] = await semilla();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco lleno'));
    await expect(actualizarEntrenamiento(press.id, [{ peso: 60, repeticiones: 10 }])).rejects.toThrow('disco lleno');
    const guardado = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY));
    expect(guardado.find((r) => r.id === press.id).pesoMaximo).toBe(600);
  });
});
