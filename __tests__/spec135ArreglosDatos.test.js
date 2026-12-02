/**
 * Spec 135: arreglos de datos del día (D1 materia nueva sin ✓, D2 medianoche, D3 peso de hoy y del alta,
 * D4 hora con dos cifras).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AppState, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import {
  actualizarSesionEstudio,
  claveSesionesDeMes,
  guardarSesionEstudio,
  STORAGE_KEY_MATERIAS,
} from '../src/services/estudioStorage';
import { STORAGE_KEY_CAMBIOS_FISICOS } from '../src/services/storage';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { useEstudio } from '../src/utils/useEstudio';
import { msHastaPasadaMedianoche, useFechaHoy, useFechaSeleccionadaDeHoy } from '../src/utils/useFechaHoy';
import { estimarGasto, textoFalta } from '../src/utils/gastoAdaptativo';
import { formatearHora24, formatearHora24DeValores, horaParaMostrar } from '../src/utils/formatoHora';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { DATOS_ALTA, pulsarTexto, rellenarPasoActual, rellenarYContinuar } from '../test-utils/altaOnboarding';

jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);

const MATERIA = { id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' };

const leerJSON = async (clave) => JSON.parse((await AsyncStorage.getItem(clave)) || 'null');

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('D1 (CA-1): la materia se valida con la lista guardada', () => {
  const HOY = obtenerFechaLocal();
  const datos = { materiaId: 'm1', tema: 'Derivadas', minutos: 45, comprension: null, apuntes: '', fecha: HOY };

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('con la lista externa vacía, guardar y actualizar funcionan si la materia está guardada', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify([MATERIA]));
    const sesion = await guardarSesionEstudio(datos, { fechaHoy: HOY, materias: [] });
    expect(sesion).toMatchObject({ materiaId: 'm1', tema: 'Derivadas' });
    const editada = await actualizarSesionEstudio(sesion.id, HOY, { ...datos, minutos: 60 }, { materias: [] });
    expect(editada.minutos).toBe(60);
    expect(await leerJSON(claveSesionesDeMes(HOY))).toHaveLength(1);
  });

  test('una materia que solo está en la lista externa (no guardada) no vale', async () => {
    await expect(guardarSesionEstudio(datos, { fechaHoy: HOY, materias: [MATERIA] })).rejects.toThrow(
      'Elige una materia o crea una nueva.'
    );
    expect(await AsyncStorage.getItem(claveSesionesDeMes(HOY))).toBeNull();
  });

  test('useEstudio.crearSesion con materiasExternas vacías guarda la sesión a la primera', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify([MATERIA]));
    const onSesionesActualizadas = jest.fn();
    const { result } = await renderHook(() =>
      useEstudio({ sesionesExternas: [], materiasExternas: [], onSesionesActualizadas })
    );
    await act(async () => {
      await result.current.crearSesion(datos);
    });
    expect(onSesionesActualizadas).toHaveBeenCalledTimes(1);
    expect(await leerJSON(claveSesionesDeMes(HOY))).toHaveLength(1);
  });

  function Envoltorio() {
    const [sesiones, setSesiones] = useState([]);
    const [materias, setMaterias] = useState([]);
    const aplicar = (set) => (f) => set((prev) => (typeof f === 'function' ? f(prev) : f));
    return (
      <EstudioConCrono
        sesionesExternas={sesiones}
        materiasExternas={materias}
        datosCargados
        onSesionesActualizadas={aplicar(setSesiones)}
        onMateriasActualizadas={aplicar(setMaterias)}
      />
    );
  }

  test('«Nueva materia» escrita sin ✓: «Guardar sesión» crea la materia y guarda la sesión con ella', async () => {
    await render(<Envoltorio />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Nueva sesión de estudio' }));
    if (!screen.queryByLabelText('Nombre de la nueva materia')) {
      await fireEvent.press(screen.getByRole('button', { name: 'Nueva materia' }));
    }
    await fireEvent.changeText(screen.getByLabelText('Nombre de la nueva materia'), 'Química');
    await fireEvent.press(screen.getByRole('radio', { name: '45 minutos' }));
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Enlaces');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));

    await waitFor(async () => {
      const guardadas = (await leerJSON(claveSesionesDeMes(HOY))) || [];
      expect(guardadas).toHaveLength(1);
    });
    const materias = await leerJSON(STORAGE_KEY_MATERIAS);
    expect(materias).toHaveLength(1);
    expect(materias[0].nombre).toBe('Química');
    const [sesion] = await leerJSON(claveSesionesDeMes(HOY));
    expect(sesion).toMatchObject({ materiaId: materias[0].id, tema: 'Enlaces', minutos: 45 });
    expect(screen.queryByText('Elige una materia o crea una nueva.')).toBeNull();
  });
});

describe('D2 (CA-2): useFechaHoy y la fecha elegida', () => {
  let oyentesAppState;
  beforeEach(() => {
    oyentesAppState = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((tipo, fn) => {
      oyentesAppState.push(fn);
      return { remove: jest.fn() };
    });
  });

  const avanzar = async (ms) => {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  };

  test('msHastaPasadaMedianoche: hasta las 00:00:01, entre 1 s y 1 h', () => {
    expect(msHastaPasadaMedianoche(new Date(2026, 10, 30, 23, 59, 58))).toBe(3000);
    expect(msHastaPasadaMedianoche(new Date(2026, 10, 30, 10, 0, 0))).toBe(60 * 60 * 1000);
    expect(msHastaPasadaMedianoche(new Date(2026, 10, 30, 23, 59, 59, 999))).toBe(1001);
  });

  test('al pasar la medianoche, «hoy» cambia solo (temporizadores falsos)', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 59, 58), doNotFake: ['nextTick', 'queueMicrotask'] });
    const { result } = await renderHook(() => useFechaHoy());
    expect(result.current).toBe('2026-11-30');
    await avanzar(2000);
    expect(result.current).toBe('2026-11-30');
    await avanzar(1500);
    expect(result.current).toBe('2026-12-01');
  });

  test('desde horas antes, el temporizador se reprograma (tope de 1 h) y llega al día nuevo', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 30, 21, 30, 0), doNotFake: ['nextTick', 'queueMicrotask'] });
    const { result } = await renderHook(() => useFechaHoy());
    await avanzar(60 * 60 * 1000);
    expect(result.current).toBe('2026-11-30');
    await avanzar(60 * 60 * 1000);
    expect(result.current).toBe('2026-11-30');
    await avanzar(60 * 60 * 1000);
    expect(result.current).toBe('2026-12-01');
  });

  test('al volver a la app (AppState «active») relee la fecha', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 0, 0), doNotFake: ['nextTick', 'queueMicrotask'] });
    const { result } = await renderHook(() => useFechaHoy());
    // La app estuvo en segundo plano: el reloj avanzó sin que corrieran los temporizadores.
    jest.setSystemTime(new Date(2026, 11, 1, 8, 0, 0));
    await act(async () => {
      oyentesAppState.forEach((fn) => fn('active'));
    });
    expect(result.current).toBe('2026-12-01');
  });

  function Vista() {
    const hoy = useFechaHoy();
    const [elegida, setElegida] = useFechaSeleccionadaDeHoy(hoy);
    return (
      <>
        <Text testID="hoy">{hoy}</Text>
        <Text testID="elegida">{elegida}</Text>
        <Text accessibilityRole="button" accessibilityLabel="Elegir 28" onPress={() => setElegida('2026-11-28')}>
          28
        </Text>
      </>
    );
  }

  test('si la fecha elegida era el «hoy» de antes, pasa al día nuevo', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 59, 59), doNotFake: ['nextTick', 'queueMicrotask'] });
    await render(<Vista />);
    expect(screen.getByTestId('elegida')).toHaveTextContent('2026-11-30');
    await avanzar(3000);
    expect(screen.getByTestId('hoy')).toHaveTextContent('2026-12-01');
    expect(screen.getByTestId('elegida')).toHaveTextContent('2026-12-01');
  });

  test('si eligió otro día a mano, se respeta al pasar la medianoche', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 59, 59), doNotFake: ['nextTick', 'queueMicrotask'] });
    await render(<Vista />);
    await fireEvent.press(screen.getByRole('button', { name: 'Elegir 28' }));
    expect(screen.getByTestId('elegida')).toHaveTextContent('2026-11-28');
    await avanzar(3000);
    expect(screen.getByTestId('hoy')).toHaveTextContent('2026-12-01');
    expect(screen.getByTestId('elegida')).toHaveTextContent('2026-11-28');
  });
});

describe('D3 (CA-3): peso de hoy en la revisión semanal y peso del alta', () => {
  test('la revisión semanal cuenta el peso de hoy («Llevas 1 peso» justo tras pesarse)', () => {
    const HOY = '2026-11-30';
    const r = estimarGasto({ comidas: [], registrosPeso: [{ fecha: HOY, pesoKg: 70, creadoEn: 1 }], hoy: HOY });
    expect(r).toEqual({ falta: 'peso', pesos: 1, diasTramo: 0 });
    expect(textoFalta(r)).toContain('Llevas 1 día con peso.');
  });

  const AHORA = new Date(2026, 10, 30, 5, 39, 0);
  const HOY = '2026-11-30';

  const avanzarTiempo = async () => {
    await act(async () => {
      await jest.runOnlyPendingTimersAsync();
    });
  };

  beforeEach(async () => {
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    await AsyncStorage.clear();
  });

  const recorrerPerfil = async () => {
    // Spec 249: los 5 pasos del alta; «Objetivo» es el último y al guardarlo se guarda el perfil.
    await rellenarYContinuar(4, DATOS_ALTA);
    await rellenarPasoActual(DATOS_ALTA);
    await pulsarTexto('Guardar perfil');
  };

  test('el alta nueva crea un registro de peso de hoy (solo peso) y avisa a la app', async () => {
    const onCambioFisicoActualizado = jest.fn();
    await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} onCambioFisicoActualizado={onCambioFisicoActualizado} />);
    await avanzarTiempo();
    await fireEvent.press(screen.getByText('Empezar'));
    await avanzarTiempo();
    await recorrerPerfil();

    const registros = await leerJSON(STORAGE_KEY_CAMBIOS_FISICOS);
    expect(registros).toHaveLength(1);
    expect(registros[0]).toMatchObject({
      soloPeso: true,
      fecha: HOY,
      pesoKg: 74,
      hora12h: '05:39',
      // Spec 205: el alta no supone el momento del día.
      momentoDia: '',
      alturaCm: 182,
      cantidadFotos: 0,
    });
    expect(onCambioFisicoActualizado).toHaveBeenCalledWith([expect.objectContaining({ fecha: HOY, pesoKg: 74 })]);
  });

  test('si ya hay un peso de hoy, el alta no crea otro', async () => {
    const previo = { id: 'p1', soloPeso: true, fecha: HOY, pesoKg: 75, creadoEn: 1 };
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify([previo]));
    await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await fireEvent.press(screen.getByText('Empezar'));
    await avanzarTiempo();
    await recorrerPerfil();
    const registros = await leerJSON(STORAGE_KEY_CAMBIOS_FISICOS);
    expect(registros).toHaveLength(1);
    expect(registros[0].id).toBe('p1');
  });

  test('editar el perfil no crea ningún registro de peso', async () => {
    const perfilInicial = {
      nombre: 'Prueba',
      sexo: 'Hombre',
      fechaNacimiento: '1995-04-12',
      alturaCm: 180,
      pesoKgBase: 80,
      fechaInicioEntreno: '2024-01-15',
      objetivo: 'Mantenimiento',
      onboardingCompletado: true,
    };
    const onPerfilActualizado = jest.fn();
    await render(
      <OnboardingBienvenidaModal visible modoEdicion perfilInicial={perfilInicial} onPerfilActualizado={onPerfilActualizado} onCerrar={jest.fn()} />
    );
    await avanzarTiempo();
    // En edición los datos ya vienen puestos: se pasa cada paso hasta «Guardar cambios».
    for (let i = 0; i < 12 && screen.queryByText('Continuar'); i += 1) {
      await fireEvent.press(screen.getByText('Continuar'));
      await avanzarTiempo();
    }
    await fireEvent.press(screen.getByText('Guardar cambios'));
    await avanzarTiempo();
    expect(onPerfilActualizado).toHaveBeenCalled();
    expect(await AsyncStorage.getItem(STORAGE_KEY_CAMBIOS_FISICOS)).toBeNull();
  });
});

describe('D4 (CA-4): la hora siempre con dos cifras', () => {
  test('«05:39» y «17:39», también al mostrar horas guardadas sin cero', () => {
    expect(formatearHora24DeValores(5, 39)).toBe('05:39');
    expect(formatearHora24DeValores(17, 39)).toBe('17:39');
    expect(formatearHora24(new Date(2026, 10, 30, 5, 39))).toBe('05:39');
    expect(horaParaMostrar('5:39')).toBe('05:39');
    expect(horaParaMostrar('17:39')).toBe('17:39');
    expect(horaParaMostrar('5:39 AM')).toBe('05:39');
  });
});
