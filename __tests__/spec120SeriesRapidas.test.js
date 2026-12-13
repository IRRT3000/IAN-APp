/**
 * Spec 120 (CA-1 y CA-2): casilla «hecha», botones ± y acciones del lector en la sesión en vivo.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Keyboard, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import { vibrarError, vibrarSerieAgregada } from '../src/services/haptics';
import { reproducirSonido } from '../src/services/sonidos';
import { guardarSesionActivaDraft } from '../src/services/storage';
import { ajustarValor, marcarHecha, rellenarSerie } from '../src/utils/seriesRapidas';
import { prepararSeriesParaGuardar } from '../src/utils/validacionSeries';

const mockIniciar = jest.fn();
const mockSaltar = jest.fn();
let mockActivo = false;
jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: mockActivo,
    terminado: false,
    restante: 0,
    iniciar: mockIniciar,
    sumar: jest.fn(),
    saltar: mockSaltar,
  }),
}));
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const ULTIMA = { fecha: '2026-11-20', series: [{ peso: 60, repeticiones: 8 }, { peso: 60, repeticiones: 8 }] };
const RUTINA = {
  id: 'r1',
  nombre: 'Empuje',
  indice: 0,
  ejercicios: [{ ejercicio: 'Press de banca', series: 3, repeticiones: 10 }],
};

const osOriginal = Platform.OS;
let oyentesTeclado;
let espiaAlerta;
beforeEach(async () => {
  jest.clearAllMocks();
  mockActivo = false;
  await AsyncStorage.clear();
  oyentesTeclado = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, fn) => {
    oyentesTeclado[evento] = [...(oyentesTeclado[evento] ?? []), fn];
    return { remove: () => { oyentesTeclado[evento] = oyentesTeclado[evento].filter((f) => f !== fn); } };
  });
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  Platform.OS = osOriginal;
  jest.restoreAllMocks();
});

const montar = async (props = {}) => {
  const onTerminar = jest.fn(() => Promise.resolve(true));
  await render(
    <LiveModeModal
      visible
      ejercicioActivo={BANCA}
      onTerminarEjercicio={onTerminar}
      onDescartarEjercicio={jest.fn()}
      {...props}
    />
  );
  await screen.findByLabelText('Peso en kilogramos, serie 1');
  // La duración del descanso (90 s por defecto) se carga al abrir.
  await act(async () => {});
  return onTerminar;
};
const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
const reps = (n) => screen.getByLabelText(`Repeticiones, serie ${n}`);
const casilla = (n) => screen.getByRole('checkbox', { name: `Serie ${n} hecha` });
const mostrarTeclado = () =>
  act(async () => [...(oyentesTeclado.keyboardWillShow ?? []), ...(oyentesTeclado.keyboardDidShow ?? [])].forEach((fn) => fn({})));

describe('utilidades puras', () => {
  test('rellenarSerie: rellena solo lo vacío; reps de la rutina sin última vez; corporal sin peso 0', () => {
    expect(rellenarSerie({ serie: 1, peso: '', repeticiones: '' }, { anterior: { peso: 60, repeticiones: 8 } })).toMatchObject({
      peso: '60',
      repeticiones: '8',
    });
    expect(rellenarSerie({ peso: '62,5', repeticiones: '' }, { anterior: { peso: 60, repeticiones: 8 } })).toMatchObject({
      peso: '62,5',
      repeticiones: '8',
    });
    expect(rellenarSerie({ peso: '', repeticiones: '' }, { repsRutina: 10 })).toMatchObject({ peso: '', repeticiones: '10' });
    expect(rellenarSerie({ peso: '', repeticiones: '' }, { anterior: { peso: 0, repeticiones: 12 }, corporal: true })).toMatchObject({
      peso: '',
      repeticiones: '12',
    });
    expect(rellenarSerie({ peso: '', repeticiones: '' }, { anterior: { peso: 82.25, repeticiones: 5 } }).peso).toBe('82,25');
  });

  test('ajustarValor: base, topes y formato', () => {
    expect(ajustarValor('', { campo: 'peso', delta: 2.5, base: 60 })).toBe('62,5');
    expect(ajustarValor('1', { campo: 'peso', delta: -2.5, base: 60 })).toBe('0');
    expect(ajustarValor('', { campo: 'peso', delta: 2.5, base: null })).toBe('2,5');
    expect(ajustarValor('999', { campo: 'peso', delta: 2.5 })).toBe('1000');
    expect(ajustarValor('8', { campo: 'repeticiones', delta: 1 })).toBe('9');
    expect(ajustarValor('1', { campo: 'repeticiones', delta: -1 })).toBe('1');
    expect(ajustarValor('', { campo: 'repeticiones', delta: -1, base: null })).toBe('1');
    expect(ajustarValor('200', { campo: 'repeticiones', delta: 1 })).toBe('200');
  });

  test('marcarHecha: marca con datos válidos, no marca sin ellos y conserva lo rellenado', () => {
    const series = [{ serie: 1, peso: '', repeticiones: '' }];
    const ok = marcarHecha(series, 0, { anterior: { peso: 60, repeticiones: 8 } });
    expect(ok.marcada).toBe(true);
    expect(ok.series[0]).toMatchObject({ peso: '60', repeticiones: '8', hecha: true });
    const sinPeso = marcarHecha(series, 0, { repsRutina: 10 });
    expect(sinPeso.marcada).toBe(false);
    expect(sinPeso.errores).toEqual({ peso: 'falta el peso' });
    expect(sinPeso.series[0]).toMatchObject({ repeticiones: '10', hecha: false });
    expect(series[0].repeticiones).toBe('');
  });

  test('prepararSeriesParaGuardar descarta `hecha`', () => {
    const r = prepararSeriesParaGuardar([{ serie: 1, peso: '60', repeticiones: '8', hecha: true }]);
    expect(r.series[0]).toEqual({ serie: 1, peso: 60, repeticiones: 8 });
  });
});

describe('CA-1: casilla «hecha»', () => {
  test('con última vez 60 × 8 y la fila vacía: rellena, marca, arranca el descanso y vibra', async () => {
    await montar({ ultimaSesion: ULTIMA });
    expect(casilla(1)).not.toBeChecked();
    await fireEvent.press(casilla(1));
    expect(peso(1).props.value).toBe('60');
    expect(reps(1).props.value).toBe('8');
    expect(casilla(1)).toBeChecked();
    expect(mockIniciar).toHaveBeenCalledWith(90);
    expect(vibrarSerieAgregada).toHaveBeenCalledTimes(1);
    expect(reproducirSonido).toHaveBeenCalledWith('serie');
    expect(guardarSesionActivaDraft).toHaveBeenCalled();
  });

  test('con «62,5» escrito, se mantiene y solo se rellenan las reps', async () => {
    await montar({ ultimaSesion: ULTIMA });
    await fireEvent.changeText(peso(1), '62,5');
    await fireEvent.press(casilla(1));
    expect(peso(1).props.value).toBe('62,5');
    expect(reps(1).props.value).toBe('8');
    expect(casilla(1)).toBeChecked();
  });

  test('sin última vez y con la fila vacía no se marca y sale el error de la serie', async () => {
    await montar();
    await fireEvent.press(casilla(1));
    expect(casilla(1)).not.toBeChecked();
    expect(screen.getByText('Serie 1: falta el peso y faltan las repeticiones.')).toBeTruthy();
    expect(peso(1).props['aria-invalid']).toBe(true);
    expect(mockIniciar).not.toHaveBeenCalled();
    expect(vibrarError).toHaveBeenCalled();
  });

  test('con rutina sin última vez: rellena las reps de la rutina y pide el peso', async () => {
    await montar({ rutinaEnCurso: RUTINA });
    await fireEvent.press(casilla(1));
    expect(reps(1).props.value).toBe('10');
    expect(casilla(1)).not.toBeChecked();
    expect(screen.getByText('Serie 1: falta el peso.')).toBeTruthy();
  });

  test('desmarcar conserva los valores; cambiar un valor la deja marcada; lo guardado no tiene `hecha`', async () => {
    const onTerminar = await montar({ ultimaSesion: ULTIMA });
    await fireEvent.press(casilla(1));
    await fireEvent.changeText(reps(1), '9');
    expect(casilla(1)).toBeChecked();
    await fireEvent.press(casilla(1));
    expect(casilla(1)).not.toBeChecked();
    expect(peso(1).props.value).toBe('60');
    expect(reps(1).props.value).toBe('9');
    await fireEvent.press(casilla(1));
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    const guardadas = onTerminar.mock.calls[0][0].seriesDetalle;
    expect(guardadas).toEqual([{ serie: 1, peso: 60, repeticiones: 9 }]);
    expect(guardadas.some((s) => 'hecha' in s)).toBe(false);
    // El borrador tampoco la guarda (lo normaliza guardarSesionActivaDraft; aquí se comprueba lo que se le pasa).
    const ultimoBorrador = guardarSesionActivaDraft.mock.calls.at(-1)?.[0];
    expect(ultimoBorrador.seriesDetalle[0]).toMatchObject({ peso: '60', repeticiones: '9' });
  });

  test('«Repetir la última vez» quita la marca', async () => {
    await montar({ ultimaSesion: ULTIMA, rutinaEnCurso: RUTINA });
    // Spec 139: las filas de la rutina vienen rellenas; vaciadas, la tabla vuelve a estar sin tocar y sale «Repetir».
    for (const n of [1, 2, 3]) {
      await fireEvent.changeText(peso(n), '');
      await fireEvent.changeText(reps(n), '');
    }
    await fireEvent.press(casilla(1));
    expect(casilla(1)).toBeChecked();
    await fireEvent.press(casilla(1));
    await fireEvent.changeText(peso(1), '');
    await fireEvent.changeText(reps(1), '');
    await fireEvent.press(screen.getByRole('button', { name: /^Repetir/ }));
    expect(casilla(1)).not.toBeChecked();
  });

  test('sin rutina: solo marcar una serie inicia el descanso aunque se agreguen filas antes y después', async () => {
    mockIniciar.mockImplementation(() => {
      mockActivo = true;
    });
    await montar({ ultimaSesion: ULTIMA });
    await fireEvent.changeText(peso(1), '65');
    await fireEvent.changeText(reps(1), '8');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(mockIniciar).not.toHaveBeenCalled();
    await fireEvent.press(casilla(1));
    expect(mockIniciar).toHaveBeenCalledWith(90);
    expect(mockIniciar).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(mockIniciar).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(mockIniciar).toHaveBeenCalledTimes(1);
    mockIniciar.mockReset();
  });

  test('en rutina: «Agregar serie» copia los segundos, persiste y respeta el tope sin disparar el descanso', async () => {
    const plancha = 'Plancha';
    await montar({
      ejercicioActivo: { ...BANCA, nombre: plancha, implemento: 'Corporal' },
      rutinaEnCurso: { ...RUTINA, ejercicios: [{ ejercicio: plancha, series: 19, repeticiones: 30, segundos: true }] },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    expect(guardarSesionActivaDraft.mock.calls.at(-1)[0].seriesDetalle.at(-1)).toMatchObject({
      serie: 20, repeticiones: '30', segundos: true, copiaAuto: true,
    });
    expect(vibrarSerieAgregada).toHaveBeenCalledTimes(1);
    expect(reproducirSonido).toHaveBeenCalledWith('serie');
    expect(mockIniciar).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Agregar serie' })).toBeDisabled();
  });

  test('en edición no hay casilla', async () => {
    await montar({ registroEditando: { id: 'r1', seriesDetalle: [{ serie: 1, peso: 60, repeticiones: 8 }] } });
    expect(screen.queryByRole('checkbox', { name: 'Serie 1 hecha' })).toBeNull();
  });
});

describe('CA-2: botones ± y acciones del lector', () => {
  test('nativo: con el foco en el peso de la serie 2, la barra del teclado suma y resta', async () => {
    await montar({ ultimaSesion: ULTIMA, rutinaEnCurso: { ...RUTINA, ejercicios: [{ ...RUTINA.ejercicios[0], series: 2 }] } });
    await fireEvent(peso(2), 'focus');
    await mostrarTeclado();
    const sumar = screen.getByRole('button', { name: '+2,5\u00A0kg: sumar a la serie 2' });
    await fireEvent.press(sumar);
    expect(peso(2).props.value).toBe('62,5');
    await fireEvent.changeText(peso(2), '1');
    await fireEvent.press(screen.getByRole('button', { name: '\u22122,5\u00A0kg: restar a la serie 2' }));
    expect(peso(2).props.value).toBe('0');
    // Listo / Ocultar teclado sigue ahí con su nombre.
    expect(screen.getByRole('button', { name: 'Ocultar teclado' })).toBeTruthy();
    // Sin el foco en un campo de serie (p. ej. en la nota), la barra queda solo con «Listo».
    await fireEvent(peso(2), 'blur');
    expect(screen.queryByTestId('ajuste-serie-teclado')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ocultar teclado' })).toBeTruthy();
  });

  test('nativo: reps «+1 rep» sobre 8 deja 9 y «−1 rep» sobre 1 deja 1', async () => {
    await montar();
    await fireEvent.changeText(reps(1), '8');
    await fireEvent(reps(1), 'focus');
    await mostrarTeclado();
    await fireEvent.press(screen.getByRole('button', { name: '+1\u00A0rep: sumar a la serie 1' }));
    expect(reps(1).props.value).toBe('9');
    await fireEvent.changeText(reps(1), '1');
    await fireEvent.press(screen.getByRole('button', { name: '\u22121\u00A0rep: restar a la serie 1' }));
    expect(reps(1).props.value).toBe('1');
  });

  test('acciones del lector: sumar, restar, increment y decrement', async () => {
    await montar({ ultimaSesion: ULTIMA });
    const nombres = peso(1).props.accessibilityActions.map((a) => a.name);
    expect(nombres).toEqual(['sumar', 'restar', 'increment', 'decrement']);
    expect(peso(1).props.accessibilityActions[0].label).toBe('Sumar 2,5 kg');
    expect(reps(1).props.accessibilityActions[1].label).toBe('Restar 1 rep');
    await fireEvent(peso(1), 'accessibilityAction', { nativeEvent: { actionName: 'sumar' } });
    expect(peso(1).props.value).toBe('62,5');
    await fireEvent(peso(1), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(peso(1).props.value).toBe('65');
    await fireEvent(peso(1), 'accessibilityAction', { nativeEvent: { actionName: 'restar' } });
    await fireEvent(peso(1), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(peso(1).props.value).toBe('60');
    await fireEvent(reps(1), 'accessibilityAction', { nativeEvent: { actionName: 'sumar' } });
    expect(reps(1).props.value).toBe('9');
    await fireEvent(reps(1), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(reps(1).props.value).toBe('8');
  });

  test('peso corporal sin valor anterior: el marcador «Mi peso» no es un valor: la base es 0', async () => {
    await montar({ ejercicioActivo: { ...BANCA, implemento: 'Corporal' } });
    expect(peso(1).props.placeholder).toBe('Mi peso');
    await fireEvent(peso(1), 'accessibilityAction', { nativeEvent: { actionName: 'sumar' } });
    expect(peso(1).props.value).toBe('2,5');
  });

  test('web (Spec 234): los botones salen bajo su serie tras enfocar un campo', async () => {
    Platform.OS = 'web';
    await montar({ ultimaSesion: ULTIMA });
    // Spec 306 (CA-2): sin foco ya salen bajo la primera serie sin marcar.
    expect(screen.getByTestId('ajuste-serie-web')).toBeTruthy();
    await fireEvent(peso(1), 'focus');
    expect(screen.getByTestId('ajuste-serie-web')).toBeTruthy();
    // El campo pierde el foco al tocar el botón: el último enfocado sigue siendo el objetivo.
    await fireEvent(peso(1), 'blur');
    await fireEvent.press(screen.getByRole('button', { name: '+2,5\u00A0kg: sumar a la serie 1' }));
    expect(peso(1).props.value).toBe('62,5');
  });
});

afterAll(() => {
  espiaAlerta?.mockRestore?.();
});
