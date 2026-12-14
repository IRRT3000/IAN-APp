/**
 * Cronómetro de estudio en la UI (Spec 100, CA-7 a CA-10 y ajustes de la revisión).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import * as ReactNative from 'react-native';
import { AppState, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import { claveSesionesDeMes, STORAGE_KEY_MATERIAS } from '../src/services/estudioStorage';
import { CLAVE_CRONOMETRO_ESTUDIO } from '../src/services/cronometroEstudioStorage';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { TEXTO_TOPE_CRONOMETRO } from '../src/utils/cronometroEstudio';
import { __reiniciarCronometroEstudioParaTests } from '../src/utils/useCronometroEstudio';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas } from '../src/utils/barraPestanas';
import { TOKENS } from '../src/theme/tokens';
import { anunciar } from '../src/utils/accesibilidad';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { vibrarAviso, vibrarSeleccionBascula } from '../src/services/haptics';

jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);
// Cuenta los renders de EstudioView: la tarjeta de estadísticas se pinta en cada render de la vista.
const mockRendersVista = { n: 0 };
jest.mock('../src/components/EstadisticasEstudioCard', () => () => {
  mockRendersVista.n += 1;
  return null;
});
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  const simulado = {};
  Object.keys(real).forEach((k) => {
    simulado[k] = typeof real[k] === 'function' ? jest.fn(() => Promise.resolve()) : real[k];
  });
  return simulado;
});

const MATERIAS = [{ id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' }];
const MIN = 60000;
const INICIO = new Date(2026, 10, 29, 10, 0, 0);

let oyentesAppState = [];
const estadoOriginal = AppState.currentState;

function Envoltorio() {
  const [sesiones, setSesiones] = useState([]);
  return (
    <EstudioConCrono
      sesionesExternas={sesiones}
      materiasExternas={MATERIAS}
      datosCargados
      onSesionesActualizadas={(f) => setSesiones((prev) => (typeof f === 'function' ? f(prev) : f))}
      onMateriasActualizadas={jest.fn()}
    />
  );
}

const avanzar = async (ms) => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
};
// Salto grande del reloj (bloqueo, segundo plano) seguido de un tick.
const saltar = async (ms) => {
  jest.setSystemTime(Date.now() + ms);
  await avanzar(1000);
};
const montar = async () => {
  const r = await render(<Envoltorio />);
  await avanzar(0);
  return r;
};
const leerClave = async () => {
  const crudo = await AsyncStorage.getItem(CLAVE_CRONOMETRO_ESTUDIO);
  return crudo === null ? null : JSON.parse(crudo);
};
const boton = (nombre) => screen.getByRole('button', { name: nombre });
// Spec 269 (CA-1): con materias, «Cronómetro» abre la hoja de materia y «Empezar» arranca.
const iniciar = async () => {
  await fireEvent.press(boton('Cronómetro de estudio: iniciar'));
  await avanzar(0);
  await fireEvent.press(boton('Empezar el cronómetro'));
  await avanzar(0);
};

beforeEach(async () => {
  jest.useFakeTimers({ now: INICIO, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.clearAllMocks();
  __reiniciarCronometroEstudioParaTests();
  AppState.currentState = 'active';
  oyentesAppState = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((tipo, fn) => {
    oyentesAppState.push(fn);
    return { remove: jest.fn() };
  });
  await AsyncStorage.clear();
  // Spec 135 (D1): la materia se valida con la lista guardada, no con la que se pasa.
  await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
});

afterEach(() => {
  jest.useRealTimers();
  AppState.currentState = estadoOriginal;
  AppState.addEventListener.mockRestore?.();
});

describe('CA-7: persistencia', () => {
  test('iniciar escribe la clave con la versión, la fecha de hoy y el inicio', async () => {
    await montar();
    await iniciar();
    expect(await leerClave()).toEqual({
      version: 1,
      fechaInicio: obtenerFechaLocal(INICIO),
      desdeMs: INICIO.getTime(),
      acumuladoMs: 0,
      materiaId: 'm1',
    });
    expect(screen.getByText('00:00')).toBeTruthy();
  });

  test('desmontar, avanzar 10 min y volver a montar muestra «10:00»', async () => {
    const { unmount } = await montar();
    await iniciar();
    await unmount();
    jest.setSystemTime(INICIO.getTime() + 10 * MIN);
    await montar();
    expect(screen.getByText('10:00')).toBeTruthy();
  });

  test('al volver a primer plano tras 30 min recalcula sin esperar al tick', async () => {
    await montar();
    await iniciar();
    AppState.currentState = 'background';
    jest.setSystemTime(INICIO.getTime() + 30 * MIN);
    AppState.currentState = 'active';
    await act(async () => {
      oyentesAppState.forEach((fn) => fn('active'));
    });
    expect(screen.getByText('30:00')).toBeTruthy();
  });

  test('con un valor corrupto arranca inactiva y borra la clave', async () => {
    await AsyncStorage.setItem(CLAVE_CRONOMETRO_ESTUDIO, '{roto');
    await montar();
    expect(boton('Cronómetro de estudio: iniciar')).toBeTruthy();
    expect(screen.queryByTestId('barra-cronometro-estudio')).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE_CRONOMETRO_ESTUDIO)).toBeNull();
  });
});

describe('CA-8: flujo', () => {
  test('hoy: «Nueva sesión» y «Cronómetro»; en un día pasado, solo «Nueva sesión»', async () => {
    await montar();
    expect(boton('Nueva sesión de estudio')).toBeTruthy();
    expect(boton('Cronómetro de estudio: iniciar')).toBeTruthy();
    await fireEvent.press(boton('Semana anterior'));
    expect(screen.queryByRole('button', { name: 'Cronómetro de estudio: iniciar' })).toBeNull();
    expect(screen.getByRole('button', { name: /^Nueva sesión de estudio el / })).toBeTruthy();
  });

  test('«Pausar» congela el tiempo aunque avance el reloj', async () => {
    await montar();
    await iniciar();
    await avanzar(65 * 1000);
    await fireEvent.press(boton('Pausar cronómetro'));
    await avanzar(0);
    expect(screen.getByText('01:05')).toBeTruthy();
    expect(screen.getByText('En pausa', { includeHiddenElements: true })).toBeTruthy();
    await saltar(20 * MIN);
    expect(screen.getByText('01:05')).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith('Cronómetro en pausa: 1 min');
  });

  test('«Terminar» con 30 min marca el chip; al guardar se borra la clave y vuelve la barra inicial', async () => {
    await montar();
    await iniciar();
    await saltar(30 * MIN - 1000);
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar(0);
    expect(screen.getByRole('radio', { name: '30 minutos' })).toBeChecked();
    expect(screen.getByText('Fecha: Hoy')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Derivadas');
    await fireEvent.press(boton('Guardar sesión de estudio'));
    await avanzar(0);
    const hoy = obtenerFechaLocal(INICIO);
    const guardadas = JSON.parse(await AsyncStorage.getItem(claveSesionesDeMes(hoy)));
    expect(guardadas).toHaveLength(1);
    expect(guardadas[0]).toMatchObject({ minutos: 30, fecha: hoy, comprension: null, apuntes: '' });
    expect(await leerClave()).toBeNull();
    expect(screen.queryByTestId('barra-cronometro-estudio')).toBeNull();
    expect(boton('Cronómetro de estudio: iniciar')).toBeTruthy();
  });

  test('con 37 min «Otro» vale 37; cerrar con la X lo deja en pausa con el mismo tiempo', async () => {
    await montar();
    await iniciar();
    await saltar(37 * MIN - 1000);
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar(0);
    expect(screen.getByLabelText('Minutos, otro valor').props.value).toBe('37');
    await fireEvent.press(boton('Cerrar'));
    await avanzar(0);
    expect(screen.getByText('37:00')).toBeTruthy();
    expect(screen.getByText('En pausa', { includeHiddenElements: true })).toBeTruthy();
    expect(await leerClave()).toMatchObject({ desdeMs: null, acumuladoMs: 37 * MIN });
  });

  test('de 23:50 a 00:20 se guarda con la fecha del día anterior y lo confirma', async () => {
    jest.setSystemTime(new Date(2026, 10, 28, 23, 50));
    const { unmount } = await montar();
    await iniciar();
    await saltar(30 * MIN - 1000);
    // Se vuelve a abrir Estudio pasada la medianoche: la vista muestra el día 29.
    await unmount();
    await montar();
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar(0);
    expect(screen.getByText('Fecha: sábado 28 de noviembre')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Integrales');
    await fireEvent.press(boton('Guardar sesión de estudio'));
    await avanzar(0);
    const guardadas = JSON.parse(await AsyncStorage.getItem(claveSesionesDeMes('2026-11-28')));
    expect(guardadas[0]).toMatchObject({ fecha: '2026-11-28', minutos: 30 });
    expect(anunciar).toHaveBeenCalledWith('Guardada el 28 de noviembre');
  });

  test('«Descartar» pide confirmación, borra la clave y lo anuncia', async () => {
    await montar();
    await iniciar();
    await saltar(5 * MIN - 1000);
    await fireEvent.press(boton('Pausar cronómetro'));
    await avanzar(0);
    await fireEvent.press(boton('Descartar cronómetro'));
    expect(mostrarAlerta).toHaveBeenCalledWith('¿Descartar el cronómetro?', 'Se perderán 5 min medidos.', expect.any(Array));
    const [, , botones] = mostrarAlerta.mock.calls[0];
    expect(botones.map((b) => [b.text, b.style])).toEqual([['Seguir', 'cancel'], ['Descartar', 'destructive']]);
    await act(async () => {
      await botones[1].onPress();
    });
    expect(await leerClave()).toBeNull();
    expect(anunciar).toHaveBeenCalledWith('Cronómetro descartado');
    expect(boton('Cronómetro de estudio: iniciar')).toBeTruthy();
  });

  test('si borrar el cronómetro falla al guardar: una sola sesión, el formulario se cierra y la barra se oculta', async () => {
    await montar();
    await iniciar();
    await saltar(15 * MIN - 1000);
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar(0);
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Series');
    const original = AsyncStorage.removeItem.getMockImplementation();
    AsyncStorage.removeItem.mockImplementationOnce(() => Promise.reject(new Error('disco lleno')));
    await fireEvent.press(boton('Guardar sesión de estudio'));
    await avanzar(0);
    AsyncStorage.removeItem.mockImplementation(original);
    const hoy = obtenerFechaLocal(INICIO);
    expect(JSON.parse(await AsyncStorage.getItem(claveSesionesDeMes(hoy)))).toHaveLength(1);
    expect(screen.queryByLabelText('Tema estudiado')).toBeNull();
    expect(mostrarAlerta).toHaveBeenCalledWith('No se pudo borrar el cronómetro', expect.stringContaining('La sesión se guardó'));
    expect(screen.queryByTestId('barra-cronometro-estudio')).toBeNull();
    // La clave sigue y se borra en el siguiente montaje.
    expect(await leerClave()).not.toBeNull();
    await screen.unmount();
    await montar();
    expect(await leerClave()).toBeNull();
    expect(screen.queryByTestId('barra-cronometro-estudio')).toBeNull();
  });

  test('con el cronómetro activo la lista deja hueco para la barra', async () => {
    await montar();
    await iniciar();
    const lista = screen.getByTestId('lista-estudio');
    const relleno = StyleSheet.flatten(lista.props.contentContainerStyle).paddingBottom;
    expect(relleno).toBeGreaterThanOrEqual(altoBarraPestanas(34) + ALTO_BARRA_ACCION_FIJA + TOKENS.spacing.md);
    const fila = screen.getByTestId('barra-cronometro-estudio');
    expect(StyleSheet.flatten(fila.props.style).minHeight).toBe(TOKENS.touchTarget.ctaHeight);
    expect(boton('Pausar cronómetro')).toHaveStyle({
      backgroundColor: TOKENS.colors.maqueta.botonSecundario,
      minHeight: TOKENS.maqueta.botones.altoSecundario,
      minWidth: TOKENS.maqueta.botones.altoSecundario,
    });
    expect(boton('Terminar y registrar la sesión')).toHaveStyle({
      backgroundColor: TOKENS.colors.maqueta.areas.estudio.acento,
      minHeight: TOKENS.maqueta.botones.altoPrimario,
      borderRadius: TOKENS.maqueta.botones.radio,
    });
  });
});

describe('CA-9: tope de 12 horas', () => {
  test('tras 721 min se pausa en 12:00:00, avisa una vez y no se puede reanudar', async () => {
    await montar();
    await iniciar();
    await saltar(721 * MIN);
    expect(screen.getByText('12:00:00')).toBeTruthy();
    expect(screen.getByText('En pausa', { includeHiddenElements: true })).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith(TEXTO_TOPE_CRONOMETRO);
    expect(vibrarAviso).toHaveBeenCalledTimes(1);
    const reanudar = boton('Reanudar cronómetro');
    expect(reanudar).toBeDisabled();
    await fireEvent.press(reanudar);
    await saltar(10 * MIN);
    expect(screen.getByText('12:00:00')).toBeTruthy();
    expect(vibrarAviso).toHaveBeenCalledTimes(1);
    expect(anunciar.mock.calls.filter(([t]) => t === TEXTO_TOPE_CRONOMETRO)).toHaveLength(1);
  });

  test('un estado guardado que ya pasó el tope se aplica al montar', async () => {
    await AsyncStorage.setItem(
      CLAVE_CRONOMETRO_ESTUDIO,
      JSON.stringify({ version: 1, fechaInicio: obtenerFechaLocal(INICIO), desdeMs: INICIO.getTime() - 800 * MIN, acumuladoMs: 0 })
    );
    await montar();
    expect(screen.getByText('12:00:00')).toBeTruthy();
    expect(vibrarAviso).toHaveBeenCalledTimes(1);
    expect(await leerClave()).toMatchObject({ desdeMs: null, acumuladoMs: 720 * MIN });
  });
});

describe('CA-10: accesibilidad y hápticos', () => {
  const recorrer = (nodo, fn) => {
    if (!nodo || typeof nodo !== 'object') return;
    if (Array.isArray(nodo)) {
      nodo.forEach((n) => recorrer(n, fn));
      return;
    }
    fn(nodo);
    recorrer(nodo.children, fn);
  };

  test('botones de 44 pt con su nombre, tiempo como timer por minutos y sin región viva', async () => {
    await montar();
    await iniciar();
    expect(vibrarSeleccionBascula).toHaveBeenCalled();
    expect(anunciar).toHaveBeenCalledWith('Cronómetro en marcha');

    await avanzar(119 * 1000);
    const tiempo = () => screen.getByRole('timer');
    expect(tiempo().props.accessibilityLabel).toBe('Tiempo de estudio: 1 minuto');
    await avanzar(1000);
    expect(tiempo().props.accessibilityLabel).toBe('Tiempo de estudio: 2 minutos');

    const pausar = boton('Pausar cronómetro');
    expect(StyleSheet.flatten(pausar.props.style).minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    const terminar = boton('Terminar y registrar la sesión');
    expect(StyleSheet.flatten(terminar.props.style).minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);

    vibrarSeleccionBascula.mockClear();
    await fireEvent.press(pausar);
    await avanzar(0);
    expect(vibrarSeleccionBascula).toHaveBeenCalledTimes(1);
    expect(tiempo().props.accessibilityLabel).toBe('Tiempo de estudio: 2 minutos, en pausa');
    for (const nombre of ['Reanudar cronómetro', 'Descartar cronómetro']) {
      expect(StyleSheet.flatten(boton(nombre).props.style).minHeight).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    }

    vibrarSeleccionBascula.mockClear();
    anunciar.mockClear();
    await fireEvent.press(boton('Reanudar cronómetro'));
    await avanzar(0);
    expect(vibrarSeleccionBascula).toHaveBeenCalledTimes(1);
    expect(anunciar).toHaveBeenCalledWith('Cronómetro en marcha');

    recorrer(screen.toJSON(), (n) => {
      if (n.props?.testID !== 'barra-nueva-sesion') return;
      recorrer(n, (h) => {
        expect(h.props?.['aria-live']).toBeUndefined();
        expect(h.props?.accessibilityLiveRegion).toBeUndefined();
      });
    });
  });
});

describe('Ajustes de la revisión de código', () => {
  const terminarYGuardarConFallo = async ({ fallaMarca }) => {
    await montar();
    await iniciar();
    await saltar(15 * MIN - 1000);
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar(0);
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Series');
    AsyncStorage.removeItem.mockImplementationOnce(() => Promise.reject(new Error('disco lleno')));
    if (fallaMarca) {
      // La sesión se guarda (primer setItem); la marca (siguiente setItem de la clave) falla.
      const real = AsyncStorage.setItem.getMockImplementation();
      AsyncStorage.setItem.mockImplementation((clave, valor) =>
        clave === CLAVE_CRONOMETRO_ESTUDIO ? Promise.reject(new Error('disco lleno')) : real(clave, valor)
      );
    }
    await fireEvent.press(boton('Guardar sesión de estudio'));
    await avanzar(0);
  };

  test('1: si no se puede borrar, la marca registradoEn sobrevive a cerrar la app y no se ofrece de nuevo', async () => {
    await terminarYGuardarConFallo({ fallaMarca: false });
    expect(mostrarAlerta).toHaveBeenCalledWith(
      'No se pudo borrar el cronómetro',
      'La sesión se guardó. El cronómetro se ocultó y se borrará la próxima vez que abras Estudio.'
    );
    expect(await leerClave()).toMatchObject({ registradoEn: expect.any(Number) });
    await screen.unmount();
    // Cerrar la app: se pierde la marca de módulo.
    __reiniciarCronometroEstudioParaTests();
    await montar();
    expect(screen.queryByTestId('barra-cronometro-estudio')).toBeNull();
    expect(boton('Cronómetro de estudio: iniciar')).toBeTruthy();
    expect(await leerClave()).toBeNull();
    const hoy = obtenerFechaLocal(INICIO);
    expect(JSON.parse(await AsyncStorage.getItem(claveSesionesDeMes(hoy)))).toHaveLength(1);
  });

  test('1: si tampoco se guarda la marca, el texto no promete borrarlo', async () => {
    const real = AsyncStorage.setItem.getMockImplementation();
    try {
      await terminarYGuardarConFallo({ fallaMarca: true });
    } finally {
      AsyncStorage.setItem.mockImplementation(real);
    }
    expect(mostrarAlerta).toHaveBeenCalledWith(
      'No se pudo borrar el cronómetro',
      'La sesión se guardó. Si el cronómetro vuelve a aparecer, descártalo para no registrarla dos veces.'
    );
    expect(screen.queryByTestId('barra-cronometro-estudio')).toBeNull();
  });

  test('4: el tick de 1 s no re-renderiza EstudioView, solo la barra', async () => {
    await montar();
    await iniciar();
    const antes = mockRendersVista.n;
    await avanzar(5000);
    expect(screen.getByText('00:05')).toBeTruthy();
    expect(mockRendersVista.n).toBe(antes);
  });

  test('5: un doble toque en «Terminar» no repite háptico ni escritura', async () => {
    await montar();
    await iniciar();
    await saltar(10 * MIN - 1000);
    vibrarSeleccionBascula.mockClear();
    AsyncStorage.setItem.mockClear();
    const terminar = boton('Terminar y registrar la sesión');
    await fireEvent.press(terminar);
    await fireEvent.press(terminar);
    await avanzar(0);
    expect(vibrarSeleccionBascula).toHaveBeenCalledTimes(1);
    expect(AsyncStorage.setItem.mock.calls.filter(([k]) => k === CLAVE_CRONOMETRO_ESTUDIO)).toHaveLength(1);
    expect(screen.getAllByLabelText('Tema estudiado')).toHaveLength(1);
  });

  test('2: en un ancho estrecho «Terminar» queda solo con icono y conserva su nombre', async () => {
    const espia = jest
      .spyOn(ReactNative.Dimensions, 'get')
      .mockReturnValue({ width: 320, height: 640, scale: 2, fontScale: 1.2 });
    try {
      await montar();
      await iniciar();
      expect(boton('Terminar y registrar la sesión')).toBeTruthy();
      expect(screen.queryByText('Terminar')).toBeNull();
      expect(screen.getByTestId('cronometro-terminar-icono')).toBeTruthy();
    } finally {
      espia.mockRestore();
    }
  });
});

