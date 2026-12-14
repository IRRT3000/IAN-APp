import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { selectionAsync } from 'expo-haptics';
import App from '../App';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import { aplicarTema, TOKENS } from '../src/theme/tokens';
import {
  cargarCambiosFisicos, cargarComidas, cargarEntrenamientos, eliminarComida, guardarComida,
  guardarVariasComidas, marcarOnboardingSaltado, obtenerFechaLocal, restaurarComida,
  STORAGE_KEY, STORAGE_KEY_CAMBIOS_FISICOS, STORAGE_KEY_COMIDAS,
} from '../src/services/storage';
import { cargarSesionesEstudio, claveSesionesDeMes } from '../src/services/estudioStorage';
import { __reiniciarToqueLigeroParaTests } from '../src/services/haptics';
import * as alertas from '../src/utils/alertUtils';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

const HOY = obtenerFechaLocal();
const fecha = new Date();
fecha.setDate(fecha.getDate() - 1);
const AYER = obtenerFechaLocal(fecha);
const MATERIAS = [{ id: 'historia', nombre: 'Historia', categoria: 'Escuela' }];
const FUERZA = { id: 'f1', fecha: AYER, ejercicio: 'Sentadilla', seriesDetalle: [{ peso: 40, repeticiones: 8 }] };
const COMIDA = { id: 'c1', fecha: HOY, tipo: 'Comida', nombre: 'Arroz', calorias: 0 };
const SESION = { id: 'e1', fecha: HOY, materiaId: 'historia', minutos: 25, tema: 'Independencia' };
const PESO = { id: 'p1', fecha: AYER, soloPeso: true, pesoKg: 70, urisFotos: [], cantidadFotos: 0 };

const VISTAS = [
  ['entrenos', EntrenamientosView, { entrenamientos: [] }, 'Empezar ejercicio', 'No se pudieron cargar tus entrenos.'],
  ['nutricion', NutricionView, { comidasExternas: [] }, 'Anotar comida', 'No se pudieron cargar tus comidas.'],
  ['estudio', EstudioConCrono, { materiasExternas: MATERIAS, sesionesExternas: [] }, 'Nueva sesión de estudio', 'No se pudieron cargar tus sesiones de estudio.'],
  ['fisico', CambioFisicoView, { cambiosExternos: [] }, 'Anotar peso sin fotos', 'No se pudieron cargar tus registros de físico.'],
];

const estilo = (elemento) => StyleSheet.flatten(elemento.props.style);
const lectura = (cargado) => ({ cargado, datosCargados: cargado });

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => aplicarTema('oscuro'));

describe.each(VISTAS)('%s', (area, Vista, props, nombreBoton, mensajeError) => {
  test.each(['claro', 'oscuro'])('una sola acción con el color del área en %s', async (tema) => {
    aplicarTema(tema);
    await render(<Vista {...props} {...lectura(true)} />);
    const guia = await screen.findByTestId(`guia-vacio-${area}`);
    const boton = within(guia).getByRole('button', { name: nombreBoton });
    expect(screen.getAllByRole('button', { name: nombreBoton })).toHaveLength(1);
    const { tarjeta, vacio, botones } = TOKENS.maqueta;
    expect(estilo(guia)).toMatchObject({
      backgroundColor: TOKENS.colors.maqueta.tarjeta,
      borderRadius: tarjeta.radio,
      marginTop: tarjeta.separacion,
      paddingVertical: vacio.rellenoVertical,
      paddingHorizontal: vacio.rellenoHorizontal,
    });
    expect(estilo(guia).borderWidth ?? 0).toBe(0);
    expect(estilo(boton)).toMatchObject({
      backgroundColor: TOKENS.colors.maqueta.areas[area].acento,
      minHeight: botones.altoPrimario,
      borderRadius: botones.radio,
    });
  });

  test('la guía espera la carga correcta y distingue el error', async () => {
    const id = `guia-vacio-${area}`;
    await render(<Vista {...props} {...lectura(false)} />);
    expect(screen.queryByTestId(id)).toBeNull();
    expect(screen.queryByText(mensajeError)).toBeNull();
    await screen.rerender(<Vista {...props} {...lectura(true)} errorCargaRegistros />);
    expect(await screen.findByText(mensajeError)).toBeTruthy();
    expect(screen.queryByTestId(id)).toBeNull();
  });
});

test('Entrenos conserva el texto de la maqueta y abre el catálogo y los planes', async () => {
  await render(<EntrenamientosView entrenamientos={[]} />);
  const guia = within(await screen.findByTestId('guia-vacio-entrenos'));
  expect(guia.getByRole('header', { name: 'Aún no hay ejercicios hoy.' })).toBeTruthy();
  expect(guia.getByText('Registra tus series para comparar lo que levantaste en cada sesión.')).toBeTruthy();
  await fireEvent.press(guia.getByRole('button', { name: 'Empezar ejercicio' }));
  expect(await screen.findByText('Catálogo de ejercicios')).toBeTruthy();
  await screen.unmount();
  await render(<EntrenamientosView entrenamientos={[]} />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Ver planes en casa' }));
  expect(await screen.findByText(/Empiezo de cero/)).toBeTruthy();
});

test('Entrenos conserva Repetir y la acción para días pasados', async () => {
  await render(<EntrenamientosView entrenamientos={[FUERZA]} />);
  expect(screen.getByRole('button', { name: 'Repetir ese entreno' })).toBeTruthy();
  expect(screen.queryByTestId('guia-vacio-entrenos')).toBeNull();
  await pulsarDiaEnTira(AYER);
  expect(screen.getByRole('button', { name: /^Añadir ejercicio al / })).toBeTruthy();
  expect(screen.queryByTestId('guia-vacio-entrenos')).toBeNull();
});

test('Nutrición abre la hoja y conserva Buscar, los días pasados y la comida de 0 kcal', async () => {
  await render(<NutricionView comidasExternas={[]} />);
  expect(screen.getByRole('button', { name: 'Buscar plato en la lista de platos comunes' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Anotar comida' }));
  expect(await screen.findByRole('header', { name: 'Anotar comida' })).toBeTruthy();
  await screen.unmount();
  await render(<NutricionView comidasExternas={[COMIDA]} />);
  expect(screen.queryByTestId('guia-vacio-nutricion')).toBeNull();
  await pulsarDiaEnTira(AYER);
  expect(screen.getByRole('button', { name: /^Sin comidas este día/ })).toBeTruthy();
  expect(screen.queryByTestId('guia-vacio-nutricion')).toBeNull();
});

test('Nutrición desactiva Anotar comida y Buscar al fallar la lectura y los recupera al cargar', async () => {
  await render(<NutricionView comidasExternas={[]} errorCargaRegistros />);
  expect(await screen.findByText('No se pudieron cargar tus comidas.')).toBeTruthy();
  const anotar = () => screen.getByRole('button', { name: 'Anotar comida' });
  const buscar = () => screen.getByRole('button', { name: 'Buscar plato en la lista de platos comunes' });
  expect(anotar()).toBeDisabled();
  expect(buscar()).toBeDisabled();
  await screen.rerender(<NutricionView comidasExternas={[]} />);
  expect(anotar()).toBeEnabled();
  expect(buscar()).toBeEnabled();
});

test.each(['en App', 'con lectura local'])('Reintentar vuelve a leer y recupera Nutrición %s', async (modo) => {
  const usaApp = modo === 'en App';
  if (usaApp) await marcarOnboardingSaltado();
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify([COMIDA]));
  const leer = AsyncStorage.getItem.getMockImplementation();
  let fallaLectura = true;
  AsyncStorage.getItem.mockImplementation((clave) =>
    clave === STORAGE_KEY_COMIDAS && fallaLectura
      ? Promise.reject(new Error('Lectura simulada'))
      : leer(clave)
  );
  const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await render(usaApp ? <App /> : <NutricionView />);
    if (usaApp) await fireEvent.press(await screen.findByRole('tab', { name: /^Nutrición/ }));
    const reintentar = { name: 'Reintentar' };
    const anotar = { name: 'Anotar comida' };
    const buscar = { name: 'Buscar plato en la lista de platos comunes' };
    await fireEvent.press(await screen.findByRole('button', reintentar));
    expect(await screen.findByRole('button', reintentar)).toBeEnabled();
    expect(screen.getByRole('button', anotar)).toBeDisabled();
    expect(screen.getByRole('button', buscar)).toBeDisabled();

    fallaLectura = false;
    await fireEvent.press(screen.getByRole('button', reintentar));
    await waitFor(() => expect(screen.getByRole('button', anotar)).toBeEnabled());
    expect(screen.getByRole('button', buscar)).toBeEnabled();
    expect(screen.getByText('Arroz')).toBeTruthy();
    expect(screen.queryByRole('button', reintentar)).toBeNull();
    expect(screen.queryByText('No se pudieron cargar tus comidas.')).toBeNull();
  } finally {
    AsyncStorage.getItem.mockImplementation(leer);
    silenciar.mockRestore();
  }
});

test('guardarVariasComidas preserva el historial si falla la lectura y lo conserva al reintentar la copia', async () => {
  const original = { ...COMIDA, fecha: AYER };
  const historial = JSON.stringify([original]);
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, historial);
  const escriturasAntes = AsyncStorage.setItem.mock.calls.length;
  AsyncStorage.getItem.mockRejectedValueOnce(new Error('Lectura simulada'));
  const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const copias = [
      { nombre: 'Arroz', tipo: 'Comida', fecha: HOY },
      { nombre: 'Sopa', tipo: 'Cena', fecha: HOY },
    ];
    await expect(guardarVariasComidas(copias)).rejects.toThrow(/no se pudo leer el historial/);
    expect(AsyncStorage.setItem.mock.calls).toHaveLength(escriturasAntes);
    expect(await AsyncStorage.getItem(STORAGE_KEY_COMIDAS)).toBe(historial);

    const lista = await guardarVariasComidas(copias);
    expect(lista).toEqual([expect.objectContaining(copias[1]), expect.objectContaining(copias[0]), original]);
    expect(await cargarComidas()).toEqual(lista);
  } finally {
    silenciar.mockRestore();
  }
});

test('Copiar conserva el historial si falla la comprobación de comidas ya registradas en el destino', async () => {
  const ayer = { ...COMIDA, id: 'ayer', fecha: AYER, calorias: 200 };
  const historial = JSON.stringify([COMIDA, ayer]);
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, historial);
  const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
  const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await render(<NutricionView comidasExternas={[ayer]} />);
    await fireEvent.press(screen.getByRole('button', { name: /^Copiar comidas de ayer/ }));
    const confirmar = alerta.mock.calls[0][2].find((boton) => boton.text === 'Copiar');
    AsyncStorage.getItem.mockRejectedValueOnce(new Error('Lectura simulada'));
    await act(async () => { await confirmar.onPress(); });
    expect(alerta.mock.lastCall[1]).toMatch(/no se pudo leer el historial/);
    expect(await AsyncStorage.getItem(STORAGE_KEY_COMIDAS)).toBe(historial);
  } finally {
    alerta.mockRestore();
    silenciar.mockRestore();
  }
});

test.each([
  ['borrar', () => eliminarComida(COMIDA.id)],
  ['deshacer un borrado', () => restaurarComida({ ...COMIDA, id: 'recuperada' }, 0)],
])('protege el historial al %s si falla la lectura', async (_accion, escribir) => {
  const historial = JSON.stringify([COMIDA]);
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, historial);
  AsyncStorage.getItem.mockRejectedValueOnce(new Error('Lectura simulada'));
  const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await expect(escribir()).rejects.toThrow(/No se pudo/);
    expect(await AsyncStorage.getItem(STORAGE_KEY_COMIDAS)).toBe(historial);
  } finally {
    silenciar.mockRestore();
  }
});

test('guardarComida conserva el historial si vuelve a fallar la lectura y permite reintentar', async () => {
  const historial = JSON.stringify([COMIDA]);
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, historial);
  const leer = AsyncStorage.getItem.getMockImplementation();
  let fallos = 2;
  AsyncStorage.getItem.mockImplementation((clave) => {
    if (clave === STORAGE_KEY_COMIDAS && fallos > 0) {
      fallos -= 1;
      return Promise.reject(new Error('Lectura simulada'));
    }
    return leer(clave);
  });
  const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const onErrorLectura = jest.fn();
    expect(await cargarComidas({ onErrorLectura })).toEqual([]);
    expect(onErrorLectura).toHaveBeenCalledTimes(1);
    const nueva = { id: 'c2', nombre: 'Tostada', fecha: HOY };
    await expect(guardarComida(nueva)).rejects.toThrow(/No se pudo guardar la comida/);
    expect(await AsyncStorage.getItem(STORAGE_KEY_COMIDAS)).toBe(historial);
    const lista = await guardarComida(nueva);
    expect(lista).toEqual([expect.objectContaining(nueva), COMIDA]);
    expect(await cargarComidas()).toEqual(lista);
  } finally {
    AsyncStorage.getItem.mockImplementation(leer);
    silenciar.mockRestore();
  }
});

test('Estudio abre el formulario, conserva Cronómetro y distingue filtro y día pasado', async () => {
  await render(<EstudioConCrono datosCargados materiasExternas={MATERIAS} />);
  expect(await screen.findByRole('button', { name: 'Cronómetro de estudio: iniciar' })).toBeTruthy();
  const guia = within(screen.getByTestId('guia-vacio-estudio'));
  __reiniciarToqueLigeroParaTests();
  selectionAsync.mockClear();
  await fireEvent.press(guia.getByRole('button', { name: 'Nueva sesión de estudio' }));
  expect(await screen.findByTestId('teclado-sesion-estudio')).toBeTruthy();
  expect(selectionAsync).toHaveBeenCalledTimes(1);
  await screen.unmount();
  await render(<EstudioConCrono datosCargados materiasExternas={MATERIAS} />);
  await pulsarDiaEnTira(AYER);
  expect(screen.getByText(/^Sin sesiones este día/)).toBeTruthy();
  expect(screen.queryByTestId('guia-vacio-estudio')).toBeNull();
  await fireEvent.press(screen.getByRole('tab', { name: /Historia/ }));
  expect(screen.getByText(/^Aún no hay sesiones de esta materia/)).toBeTruthy();
  expect(screen.queryByTestId('guia-vacio-estudio')).toBeNull();
  await screen.unmount();
  await render(<EstudioConCrono datosCargados materiasExternas={MATERIAS} sesionesExternas={[SESION]} />);
  expect(screen.queryByTestId('guia-vacio-estudio')).toBeNull();
});

test('Nueva sesión en la barra fija de Estudio abre el formulario con un solo pulso háptico', async () => {
  await render(<EstudioConCrono datosCargados materiasExternas={MATERIAS} sesionesExternas={[SESION]} />);
  const barra = within(screen.getByTestId('barra-nueva-sesion'));
  __reiniciarToqueLigeroParaTests();
  selectionAsync.mockClear();
  await fireEvent.press(barra.getByRole('button', { name: 'Nueva sesión de estudio' }));
  expect(await screen.findByTestId('teclado-sesion-estudio')).toBeTruthy();
  expect(selectionAsync).toHaveBeenCalledTimes(1);
});

test('Estudio muestra el aviso de lectura junto a una sesión recuperada de otro mes', async () => {
  const otroMes = HOY.startsWith('2024-01') ? '2024-02-01' : '2024-01-01';
  await AsyncStorage.multiSet([
    [claveSesionesDeMes(otroMes), '{'],
    [claveSesionesDeMes(HOY), JSON.stringify([SESION])],
  ]);
  const onErrorLectura = jest.fn();
  const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
  let sesiones;
  try {
    sesiones = await cargarSesionesEstudio({ onErrorLectura });
  } finally {
    silenciar.mockRestore();
  }
  expect(onErrorLectura).toHaveBeenCalledTimes(1);
  await render(<EstudioConCrono datosCargados materiasExternas={MATERIAS} sesionesExternas={sesiones} errorCargaRegistros />);
  expect(screen.getByRole('button', { name: /Sesión de Historia, tema: Independencia/ })).toBeTruthy();
  expect(screen.getByText('No se pudieron cargar tus sesiones de estudio.')).toBeTruthy();
  expect(screen.queryByTestId('guia-vacio-estudio')).toBeNull();
});

test('Físico abre Anotar peso y conserva la barra cuando hay historial', async () => {
  await render(<CambioFisicoView cambiosExternos={[]} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Anotar peso sin fotos' }));
  expect(await screen.findByRole('button', { name: 'Guardar peso' })).toBeTruthy();
  await screen.unmount();
  await render(<CambioFisicoView cambiosExternos={[PESO]} />);
  expect(screen.getByTestId('barra-anotar-peso')).toBeTruthy();
  expect(screen.queryByTestId('guia-vacio-fisico')).toBeNull();
});

test.each([
  [cargarEntrenamientos, STORAGE_KEY],
  [cargarComidas, STORAGE_KEY_COMIDAS],
  [cargarCambiosFisicos, STORAGE_KEY_CAMBIOS_FISICOS],
  [cargarSesionesEstudio, null],
])('el lector %p distingue AsyncStorage vacío de una lectura fallida', async (cargar, clave) => {
  const onErrorLectura = jest.fn();
  expect(await cargar({ onErrorLectura })).toEqual([]);
  expect(onErrorLectura).not.toHaveBeenCalled();
  const metodo = clave ? 'getItem' : 'getAllKeys';
  const espia = jest.spyOn(AsyncStorage, metodo).mockRejectedValueOnce(new Error('Lectura simulada'));
  const silenciar = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    expect(await cargar({ onErrorLectura })).toEqual([]);
    expect(onErrorLectura).toHaveBeenCalledTimes(1);
  } finally {
    espia.mockRestore();
    silenciar.mockRestore();
  }
});
