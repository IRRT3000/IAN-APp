/**
 * Spec 105a y 105b: sesión en vivo sin bloqueos ni datos imposibles, y la tabla primero.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import { anunciarError } from '../src/utils/accesibilidad';
import { guardarSesionActivaDraft } from '../src/services/storage';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const FLEXIONES = { id: 'e2', nombre: 'Flexiones', grupoMuscular: 'Pecho', implemento: 'Corporal' };
const RUTINA = {
  id: 'plantilla-empuje',
  nombre: 'Empuje',
  indice: 0,
  ejercicios: [
    { ejercicio: 'Press de banca', series: 3, repeticiones: 8 },
    { ejercicio: 'Press inclinado', series: 3, repeticiones: 10 },
    { ejercicio: 'Fondos', series: 3, repeticiones: 10 },
    { ejercicio: 'Aperturas', series: 3, repeticiones: 12 },
    { ejercicio: 'Tríceps', series: 3, repeticiones: 12 },
  ],
};
const ULTIMA = { fecha: '2026-11-20', series: [{ peso: 80, repeticiones: 8 }] };

let espiaAlerta;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  espiaAlerta.mockRestore();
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
  return onTerminar;
};
const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
const reps = (n) => screen.getByLabelText(`Repeticiones, serie ${n}`);
const escribir = async (n, p, r) => {
  await fireEvent.changeText(peso(n), p);
  await fireEvent.changeText(reps(n), r);
};
const terminar = (nombre = 'Terminar y guardar ejercicio') => fireEvent.press(screen.getByRole('button', { name: nombre }));
const guardarYSeguir = () =>
  fireEvent.press(screen.getByRole('button', { name: 'Guardar y seguir: pasar a Press inclinado' }));

describe('105a — CA-a1 filas vacías', () => {
  test('rutina de 3 filas con una vacía guarda 2 series numeradas 1 y 2', async () => {
    const onTerminar = await montar({ rutinaEnCurso: RUTINA });
    await escribir(1, '85', '8');
    await escribir(2, '85', '7');
    await guardarYSeguir();
    expect(onTerminar).toHaveBeenCalledTimes(1);
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toEqual([
      { serie: 1, peso: 85, repeticiones: 8 },
      { serie: 2, peso: 85, repeticiones: 7 },
    ]);
  });

  test('con las 3 filas vacías no guarda y avisa', async () => {
    const onTerminar = await montar({ rutinaEnCurso: RUTINA });
    await guardarYSeguir();
    expect(onTerminar).not.toHaveBeenCalled();
    expect(screen.getByText('Escribe el peso y las repeticiones de al menos una serie.')).toBeTruthy();
  });

  test('una fila a medias sigue siendo error', async () => {
    const onTerminar = await montar();
    await fireEvent.changeText(peso(1), '85');
    await terminar();
    expect(onTerminar).not.toHaveBeenCalled();
    expect(screen.getByText('Serie 1: faltan las repeticiones.')).toBeTruthy();
  });
});

describe('105a — CA-a2 peso corporal', () => {
  test('reps sin peso se guarda con peso 0 y el campo dice «Mi peso»', async () => {
    const onTerminar = await montar({ ejercicioActivo: FLEXIONES });
    expect(peso(1).props.placeholder).toBe('Mi peso');
    await fireEvent.changeText(reps(1), '10');
    await terminar();
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toEqual([{ serie: 1, peso: 0, repeticiones: 10 }]);
  });

  test('con valor anterior el gris sigue siendo ese valor', async () => {
    await montar({ ejercicioActivo: FLEXIONES, ultimaSesion: { fecha: '2026-11-20', series: [{ peso: 10, repeticiones: 12 }] } });
    expect(peso(1).props.placeholder).toBe('10');
  });
});

describe('105a — CA-a3 y CA-a4 nada se borra en silencio', () => {
  test('«12,5» tecla a tecla en reps queda «12,5» y da error de enteros', async () => {
    const onTerminar = await montar();
    await fireEvent.changeText(peso(1), '60');
    for (const tecla of ['1', '2', ',', '5']) {
      await fireEvent.changeText(reps(1), `${reps(1).props.value}${tecla}`);
    }
    expect(reps(1).props.value).toBe('12,5');
    await terminar();
    expect(screen.getByText('Serie 1: las repeticiones son números enteros.')).toBeTruthy();
    expect(onTerminar).not.toHaveBeenCalled();
  });

  test('«12» se guarda como 12', async () => {
    const onTerminar = await montar();
    await escribir(1, '60', '12');
    await terminar();
    expect(onTerminar.mock.calls[0][0].seriesDetalle[0].repeticiones).toBe(12);
  });

  test('«-5» en peso se conserva y da error; «82,5» sigue siendo 82,5', async () => {
    const onTerminar = await montar();
    await escribir(1, '-5', '8');
    expect(peso(1).props.value).toBe('-5');
    await terminar();
    expect(screen.getByText('Serie 1: el peso no es válido.')).toBeTruthy();
    expect(onTerminar).not.toHaveBeenCalled();
    await fireEvent.changeText(peso(1), '82,5');
    await terminar();
    expect(onTerminar.mock.calls[0][0].seriesDetalle[0].peso).toBe(82.5);
  });
});

describe('105a — CA-a5 errores juntos', () => {
  test('nombra las dos series y marca solo los campos que fallan', async () => {
    const onTerminar = await montar();
    await escribir(1, '1000,5', '201');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    await escribir(2, '80', '');
    await terminar();
    expect(onTerminar).not.toHaveBeenCalled();
    const aviso = screen.getByText(/Serie 1: el peso máximo es 1000 kg y el máximo es 200 repeticiones\./);
    expect(aviso.props.children).toContain('Serie 2: faltan las repeticiones.');
    expect(peso(1).props['aria-invalid']).toBe(true);
    expect(reps(1).props['aria-invalid']).toBe(true);
    expect(reps(2).props['aria-invalid']).toBe(true);
    expect(peso(2).props['aria-invalid']).toBeFalsy();
    expect(anunciarError).toHaveBeenCalledTimes(1);
  });

  test('al corregir un campo se quita solo su marca', async () => {
    await montar();
    await escribir(1, '1000,5', '201');
    await terminar();
    await fireEvent.changeText(peso(1), '100');
    expect(peso(1).props['aria-invalid']).toBe(false);
    expect(reps(1).props['aria-invalid']).toBe(true);
  });
});

describe('105a — CA-a6 valores raros', () => {
  const botonesDelDialogo = () => espiaAlerta.mock.calls[0][2];

  test('999 × 8 con máximo 85 pide confirmación; «Revisar» no guarda y guarda el borrador', async () => {
    const onTerminar = await montar({ pesoMaximoPrevio: 85 });
    await escribir(1, '999', '8');
    await terminar();
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    const [titulo, mensaje] = espiaAlerta.mock.calls[0];
    expect(titulo).toBe('¿Seguro que es correcto?');
    expect(mensaje).toContain('999 kg');
    expect(mensaje).toContain('85 kg');
    const [revisar, guardarIgual] = botonesDelDialogo();
    expect(revisar).toMatchObject({ text: 'Revisar', style: 'cancel' });
    expect(guardarIgual.text).toBe('Guardar igual');
    guardarSesionActivaDraft.mockClear();
    await revisar.onPress();
    expect(onTerminar).not.toHaveBeenCalled();
    expect(guardarSesionActivaDraft).toHaveBeenCalled();
    // Tras «Revisar», el candado se suelta: otro toque vuelve a preguntar.
    await terminar();
    expect(espiaAlerta).toHaveBeenCalledTimes(2);
  });

  test('«Guardar igual» guarda una vez; un doble toque abre un solo diálogo', async () => {
    const onTerminar = await montar({ pesoMaximoPrevio: 85 });
    await escribir(1, '999', '8');
    await terminar();
    await terminar();
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    await botonesDelDialogo()[1].onPress();
    expect(onTerminar).toHaveBeenCalledTimes(1);
    expect(onTerminar.mock.calls[0][0].seriesDetalle[0].peso).toBe(999);
  });

  test('150 × 8 con máximo 85 guarda sin preguntar; 60 × 150 pregunta', async () => {
    const onTerminar = await montar({ pesoMaximoPrevio: 85 });
    await escribir(1, '150', '8');
    await terminar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar).toHaveBeenCalledTimes(1);
  });

  test('60 × 150 pregunta por las reps', async () => {
    await montar({ pesoMaximoPrevio: 85 });
    await escribir(1, '60', '150');
    await terminar();
    expect(espiaAlerta.mock.calls[0][1]).toBe('150 repeticiones en una serie es mucho.');
  });
});

describe('105b — CA-b1 la tabla primero', () => {
  test('la tabla de series va antes que «La última vez»', async () => {
    await montar({ ultimaSesion: ULTIMA });
    const json = JSON.stringify(screen.toJSON());
    const iTabla = json.indexOf('"testID":"tabla-series"');
    const iUltima = json.indexOf('La última vez');
    expect(iTabla).toBeGreaterThan(-1);
    expect(iUltima).toBeGreaterThan(-1);
    expect(iTabla).toBeLessThan(iUltima);
  });

  test('la línea de rutina es un solo texto', async () => {
    await montar({ rutinaEnCurso: RUTINA });
    expect(screen.getByText('Empuje · Ejercicio 1 de 5 · Después: Press inclinado')).toBeTruthy();
  });
});

describe('105b — CA-b2 pie que crece', () => {
  test('los botones del pie usan altura mínima, no fija', async () => {
    // Spec 199 (CA-2): el mock de Dimensions de jest trae fontScale 2 (escala 1,4 → pie compacto); aquí, letra normal.
    const dimensiones = jest
      .spyOn(require('react-native').Dimensions, 'get')
      .mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1 });
    await montar();
    const principal = StyleSheet.flatten(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }).props.style);
    const agregar = StyleSheet.flatten(screen.getByRole('button', { name: 'Agregar serie' }).props.style);
    [principal, agregar].forEach((estilo) => {
      expect(estilo.height).toBeUndefined();
      expect(estilo.minHeight).toBeGreaterThanOrEqual(48);
    });
    expect(screen.getByText('Terminar y guardar ejercicio')).toBeTruthy();
    dimensiones.mockRestore();
  });

  test('el contenido deja tanto hueco como mide el pie', async () => {
    await montar();
    await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 180 } },
    });
    const scroll = screen.getByTestId('scroll-live-mode');
    const interior = StyleSheet.flatten(scroll.props.contentContainerStyle);
    expect(interior.paddingBottom).toBeGreaterThanOrEqual(180);
  });
});

describe('Revisión 105a/105b', () => {
  const RN = require('react-native');
  const { fijarTamanoTexto } = require('../src/utils/estadoPantalla');
  afterEach(() => {
    fijarTamanoTexto('normal');
  });
  const ventana = () =>
    jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1 });
  const layout = (y, height) => ({ nativeEvent: { layout: { x: 0, y, width: 390, height } } });

  test('peso corporal con 0 la última vez: el ejemplo es «Mi peso»', async () => {
    await montar({ ejercicioActivo: FLEXIONES, ultimaSesion: { fecha: '2026-11-20', series: [{ peso: 0, repeticiones: 12 }] } });
    expect(peso(1).props.placeholder).toBe('Mi peso');
    expect(reps(1).props.placeholder).toBe('12');
  });

  // Spec 159: 10 para que «72.5 kg» o «10 reps» pegados lleguen enteros; los topes los sigue avisando la 105a.
  test('maxLength 10 en peso y reps', async () => {
    await montar();
    expect(peso(1).props.maxLength).toBe(10);
    expect(reps(1).props.maxLength).toBe(10);
  });

  test('con letra normal la nota y «Saltar» van encima de la tabla; con «Más grande», debajo', async () => {
    ventana();
    await montar({ rutinaEnCurso: RUTINA });
    let json = JSON.stringify(screen.toJSON());
    expect(json.indexOf('Saltar ejercicio')).toBeLessThan(json.indexOf('"testID":"tabla-series"'));
    await screen.unmount();
    fijarTamanoTexto('muy_grande');
    await montar({ rutinaEnCurso: RUTINA });
    json = JSON.stringify(screen.toJSON());
    expect(json.indexOf('Saltar ejercicio')).toBeGreaterThan(json.indexOf('"testID":"tabla-series"'));
    expect(screen.getByRole('button', { name: 'Saltar Press de banca' })).toBeTruthy();
  });

  test('red de seguridad: si la primera fila queda bajo el pie, desplaza una sola vez sin animación', async () => {
    const scrollTo = jest.fn();
    jest.spyOn(RN.ScrollView.prototype, 'scrollTo').mockImplementation(scrollTo);
    await montar();
    await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', layout(0, 150));
    await fireEvent(screen.getByTestId('scroll-live-mode'), 'layout', layout(0, 400));
    await fireEvent(screen.getByTestId('tabla-series'), 'layout', layout(300, 200));
    // La primera fila es el primer antepasado del campo de peso con onLayout.
    let nodo = peso(1);
    while (nodo && typeof nodo.props?.onLayout !== 'function') nodo = nodo.parent;
    expect(nodo).toBeTruthy();
    await fireEvent(nodo, 'layout', layout(30, 48));
    // fondo 300 + 30 + 48 = 378; se ve hasta 400 − 150 = 250 → y = 128 + 16.
    // (El scroll a y = 0 al abrir es de la Spec 101.)
    const desplazamientos = () => scrollTo.mock.calls.filter(([o]) => o?.y > 0);
    expect(desplazamientos()).toEqual([[{ y: 144, animated: false }]]);
    await fireEvent(screen.getByTestId('tabla-series'), 'layout', layout(310, 200));
    expect(desplazamientos()).toHaveLength(1);
  });

  test('red de seguridad: si la fila ya se ve, no desplaza', async () => {
    const scrollTo = jest.fn();
    jest.spyOn(RN.ScrollView.prototype, 'scrollTo').mockImplementation(scrollTo);
    await montar();
    await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', layout(0, 150));
    await fireEvent(screen.getByTestId('scroll-live-mode'), 'layout', layout(0, 700));
    await fireEvent(screen.getByTestId('tabla-series'), 'layout', layout(200, 200));
    let nodo = peso(1);
    while (nodo && typeof nodo.props?.onLayout !== 'function') nodo = nodo.parent;
    await fireEvent(nodo, 'layout', layout(30, 48));
    expect(scrollTo.mock.calls.filter(([o]) => o?.y > 0)).toEqual([]);
  });
});
