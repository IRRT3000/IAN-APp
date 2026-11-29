/**
 * Spec 103 (revisión, bloqueante): tras «Borrar todos los datos», un consejo del día o un análisis de
 * Estudio que seguían en curso no devuelven nada ni vuelven a escribir sus claves.
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as estudioStorage from '../src/services/estudioStorage';
import * as accesibilidad from '../src/utils/accesibilidad';
import { obtenerConsejoDelDia, STORAGE_KEY_CONSEJO_DIARIO, __reiniciarConsejoParaTests } from '../src/services/consejoDiario';
import { borrarTodosLosDatos } from '../src/services/borrarTodo';
import { useEstudio } from '../src/utils/useEstudio';
import { obtenerFechaLocal } from '../src/services/storage';

const diferido = () => {
  let resolver;
  const promesa = new Promise((r) => (resolver = r));
  return { promesa, resolver };
};

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarConsejoParaTests();
});
afterEach(() => jest.restoreAllMocks());

const CONSEJO = { titulo: 'Agua', consejo: 'Bebe un vaso más esta tarde.', area: 'agua', accion: 'agua' };

test('un consejo pendiente al borrar no aparece y su clave no se reescribe', async () => {
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('CLAVE_DE_PRUEBA_1234567890abcdef');
  const respuesta = diferido();
  const pedir = jest.fn(() => respuesta.promesa);
  const hoy = obtenerFechaLocal();
  const viejo = obtenerConsejoDelDia({ fechaHoy: hoy, contexto: { hayDatos: true }, pedir });
  await act(async () => {});
  expect(pedir).toHaveBeenCalledTimes(1);

  await borrarTodosLosDatos();
  // Inicio remontado: no recoge la promesa vieja, pide de nuevo (y esa sí puede guardar).
  const otra = diferido();
  pedir.mockImplementationOnce(() => otra.promesa);
  const nuevo = obtenerConsejoDelDia({ fechaHoy: hoy, contexto: { hayDatos: true }, pedir });
  expect(nuevo).not.toBe(viejo);

  respuesta.resolver({ consejo: CONSEJO });
  await expect(viejo).resolves.toBeNull();
  expect(await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO)).toBeNull();
  otra.resolver({ consejo: null });
  await expect(nuevo).resolves.toBeNull();
});

test('un análisis de Estudio en curso al borrar no guarda el resumen ni avisa', async () => {
  const hoy = obtenerFechaLocal();
  // Spec 115: sin clave, manejarAnalizar ya no llama a Gemini (clave falsa, Gemini simulado).
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba');
  jest.spyOn(estudioStorage, 'existeClaveResumenEstudio').mockResolvedValue(false);
  const guardar = jest.spyOn(estudioStorage, 'guardarResumenEstudio');
  const anunciar = jest.spyOn(accesibilidad, 'anunciar');
  const respuesta = diferido();
  jest.spyOn(gemini, 'analizarEstudioDelDiaConGemini').mockImplementation(() => respuesta.promesa);
  const sesiones = [{ id: 's1', fecha: hoy, materiaId: 'm1', minutos: 30, tema: 'Derivadas', apuntes: 'Regla de la cadena', creadaEn: 1 }];
  const { result } = await renderHook(() =>
    useEstudio({ sesionesExternas: sesiones, materiasExternas: [{ id: 'm1', nombre: 'Cálculo' }], onSesionesActualizadas: jest.fn(), onMateriasActualizadas: jest.fn() })
  );
  let analisis;
  await act(async () => {
    analisis = result.current.manejarAnalizar();
  });
  expect(gemini.analizarEstudioDelDiaConGemini).toHaveBeenCalledTimes(1);

  await borrarTodosLosDatos();
  await act(async () => {
    respuesta.resolver({ resultado: { resumen: 'x' }, modeloUsado: 'm', hora12h: '9:00 a. m.' });
    await analisis;
  });
  expect(guardar).not.toHaveBeenCalled();
  expect(anunciar).not.toHaveBeenCalledWith('Resumen del día de estudio listo');
  const claves = await AsyncStorage.getAllKeys();
  expect(claves.filter((k) => k.startsWith('@fitness_tracker_resumen_estudio'))).toEqual([]);
  expect(result.current.analizando).toBe(false);
});
