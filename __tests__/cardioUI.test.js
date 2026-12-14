/**
 * Spec 097: cardio en Entrenos, Inicio y el resumen del día (CA-4 de UI, CA-5 a CA-9).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import MenuBienvenida from '../src/components/MenuBienvenida';
import DaySummaryModal from '../src/components/heatmap/DaySummaryModal';
import AvisoDeshacer from '../src/components/base/AvisoDeshacer';
import * as storage from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';
import * as confirmacion from '../src/utils/confirmacionGuardado';
import * as sonidos from '../src/services/sonidos';
import { anunciarError } from '../src/utils/accesibilidad';
import { reiniciarDeshacerParaTests } from '../src/utils/deshacer';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import { MENSAJES_CARDIO } from '../src/utils/cardio';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

// Spec 105 (CA-f3): el doble del catálogo solo expone «Registrar como cardio» (lo que pasa la búsqueda).
jest.mock('../src/components/CatalogoEjerciciosModal', () => {
  const { Pressable, Text: TextoRN } = require('react-native');
  return function CatalogoDoble({ visible, onRegistrarCardio }) {
    if (!visible) return null;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Doble cardio nadar" onPress={() => onRegistrarCardio('nadar')}>
        <TextoRN>CATÁLOGO ABIERTO</TextoRN>
      </Pressable>
    );
  };
});
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
// Live Mode se sustituye por una marca visible: así se ve que editar un cardio no lo abre.
jest.mock('../src/components/LiveModeModal', () => {
  const { Text: TextoRN } = require('react-native');
  return function LiveModeDoble({ visible }) {
    return visible ? <TextoRN>LIVE MODE ABIERTO</TextoRN> : null;
  };
});
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const HOY = storage.obtenerFechaLocal();
const ayer = () => {
  const d = new Date();
  return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
};

const cardio = (id, fecha, extra = {}) => ({
  id,
  tipo: 'cardio',
  actividad: 'correr',
  ejercicio: 'Correr',
  minutos: 30,
  distanciaKm: 2.5,
  grupoMuscular: 'Cardio',
  implemento: 'Ninguno',
  series: 0,
  repeticiones: 0,
  peso: 0,
  pesoMaximo: 0,
  volumenTotal: 0,
  seriesDetalle: [],
  fecha,
  creadoEn: 2,
  ...extra,
});
const fuerza = (id, fecha, ejercicio = 'Remo') => ({
  id,
  ejercicio,
  fecha,
  creadoEn: 1,
  grupoMuscular: 'Espalda',
  implemento: 'Máquina',
  series: 2,
  repeticiones: 20,
  peso: 50,
  pesoMaximo: 50,
  volumenTotal: 1000,
  seriesDetalle: [
    { serie: 1, peso: 50, repeticiones: 10 },
    { serie: 2, peso: 50, repeticiones: 10 },
  ],
});

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
  });

function Entrenos({ inicial }) {
  const [lista, setLista] = useState(inicial);
  return (
    <>
      <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />
      <AvisoDeshacer />
    </>
  );
}

const montar = async (lista = []) => {
  await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(lista));
  await render(<Entrenos inicial={lista} />);
  await vaciar();
};

let espiaAlerta;
let espiaConfirmacion;
beforeEach(async () => {
  jest.clearAllMocks();
  reiniciarDeshacerParaTests();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  espiaConfirmacion = jest.spyOn(confirmacion, 'mostrarConfirmacion');
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});
afterEach(() => {
  jest.useRealTimers();
  espiaAlerta.mockRestore();
  espiaConfirmacion.mockRestore();
});

const rellenarYGuardar = async ({ actividad = 'Correr', minutos = '30', distancia = '2,5' } = {}) => {
  await fireEvent.press(screen.getByRole('radio', { name: actividad }));
  await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), minutos);
  await fireEvent.changeText(screen.getByLabelText('Distancia en kilómetros, opcional'), distancia);
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
  await vaciar();
};

describe('CA-5: crear', () => {
  test('hoy: botón, modal con «Caminar» marcado, guardado con la fecha de hoy y tarjeta', async () => {
    await montar([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Cardio: registrar' }));
    expect(screen.getByRole('header', { name: 'Registrar cardio' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Caminar' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Correr' })).not.toBeChecked();
    expect(screen.getByLabelText('Día: Hoy')).toBeTruthy();
    expect(screen.queryByLabelText('Nombre de la actividad, obligatorio')).toBeNull();

    await rellenarYGuardar();
    const guardados = await storage.cargarEntrenamientos();
    expect(guardados).toHaveLength(1);
    expect(guardados[0]).toEqual(
      expect.objectContaining({ tipo: 'cardio', actividad: 'correr', minutos: 30, distanciaKm: 2.5, fecha: HOY })
    );
    expect(screen.getByText('Correr · 30 min · 2,5 km')).toBeTruthy();
    expect(espiaConfirmacion).toHaveBeenCalledWith('Cardio guardado');
    expect(screen.queryByRole('header', { name: 'Registrar cardio' })).toBeNull();
    expect(screen.getByText('Hoy · 30 min de cardio')).toBeTruthy();
    // RF-4: sin «Ver progreso» ni series.
    expect(screen.queryByRole('button', { name: /Ver progreso/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Ver series|Ver \d+ series/ })).toBeNull();
  });

  test('un día pasado: el botón lo nombra y se guarda con esa fecha', async () => {
    await montar([]);
    // Spec 141: la tira va de lunes a domingo; si ayer cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(ayer());
    const legible = etiquetaFecha(ayer(), { conAnio: false });
    await fireEvent.press(screen.getByRole('button', { name: `Cardio: registrar el ${legible}` }));
    expect(screen.getByLabelText(`Día: ${legible}`)).toBeTruthy();
    await rellenarYGuardar({ actividad: 'Bici', minutos: '45', distancia: '' });
    const guardados = await storage.cargarEntrenamientos();
    expect(guardados[0]).toEqual(expect.objectContaining({ ejercicio: 'Bici', minutos: 45, distanciaKm: null, fecha: ayer() }));
    expect(screen.getByText('Bici · 45 min')).toBeTruthy();
  });

  test('«Otra» pide el nombre y lo usa en la tarjeta', async () => {
    await montar([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Cardio: registrar' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Otra' }));
    await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '20');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await vaciar();
    expect(screen.getByText(MENSAJES_CARDIO.nombre)).toBeTruthy();
    expect(await storage.cargarEntrenamientos()).toEqual([]);
    await fireEvent.changeText(screen.getByLabelText('Nombre de la actividad, obligatorio'), '  Elíptica ');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await vaciar();
    expect(screen.getByText('Elíptica · 20 min')).toBeTruthy();
  });

  test('si falla el guardado: mostrarAlerta y el modal sigue abierto', async () => {
    await montar([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Cardio: registrar' }));
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('lleno'));
    await rellenarYGuardar();
    expect(espiaAlerta).toHaveBeenCalledWith('Error al guardar', 'lleno', expect.any(Array));
    expect(screen.getByRole('header', { name: 'Registrar cardio' })).toBeTruthy();
    expect(espiaConfirmacion).not.toHaveBeenCalled();
  });
});

describe('Spec 105 (CA-f3): desde la búsqueda del catálogo', () => {
  test('«Registrar como cardio» cierra el catálogo y abre cardio con esa actividad marcada', async () => {
    await montar([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar ejercicio' }));
    expect(screen.getByText('CATÁLOGO ABIERTO')).toBeTruthy();
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    await fireEvent.press(screen.getByRole('button', { name: 'Doble cardio nadar' }));
    expect(screen.queryByText('CATÁLOGO ABIERTO')).toBeNull();
    // Cardio se abre tras el retardo de transición de modales, no en el mismo tick.
    expect(screen.queryByRole('header', { name: 'Registrar cardio' })).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(220);
    });
    jest.useRealTimers();
    expect(screen.getByRole('header', { name: 'Registrar cardio' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Nadar' })).toBeChecked();
    // Abrir cardio después de forma normal vuelve a «Caminar».
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Cardio: registrar' }));
    expect(screen.getByRole('radio', { name: 'Caminar' })).toBeChecked();
  });
});

describe('CA-6: error', () => {
  test('«12,5» en minutos muestra el error, lo anuncia y no escribe', async () => {
    await montar([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Cardio: registrar' }));
    const espiaSet = jest.spyOn(AsyncStorage, 'setItem');
    espiaSet.mockClear();
    await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '12,5');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await vaciar();
    expect(screen.getByText(MENSAJES_CARDIO.minutos)).toBeTruthy();
    expect(anunciarError).toHaveBeenCalledTimes(1);
    expect(anunciarError).toHaveBeenCalledWith(MENSAJES_CARDIO.minutos);
    expect(espiaSet).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Minutos, obligatorio').props['aria-invalid']).toBe(true);
    // Al corregir el campo, el error se va.
    await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '12');
    expect(screen.queryByText(MENSAJES_CARDIO.minutos)).toBeNull();
  });
});

describe('CA-7: editar', () => {
  test('«Editar Correr» abre el modal de cardio (no Live Mode) y guarda con el mismo id y fecha', async () => {
    const original = cardio('k1', ayer());
    await montar([original]);
    // Spec 141: la tira va de lunes a domingo; si ayer cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(ayer());
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Correr' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Editar Correr' }));
    expect(screen.getByRole('header', { name: 'Editar cardio' })).toBeTruthy();
    expect(screen.queryByText('LIVE MODE ABIERTO')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Correr' })).toBeChecked();
    expect(screen.getByLabelText('Minutos, obligatorio').props.value).toBe('30');
    expect(screen.getByLabelText('Distancia en kilómetros, opcional').props.value).toBe('2,5');

    await fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '45');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await vaciar();
    const [editado] = await storage.cargarEntrenamientos();
    expect(editado).toEqual({ ...original, minutos: 45 });
    expect(espiaConfirmacion).toHaveBeenCalledWith('Cardio actualizado');
    expect(screen.getByText('Correr · 45 min · 2,5 km')).toBeTruthy();
  });
});

describe('CA-8: borrar', () => {
  test('un toque lo quita sin alerta; «Deshacer» lo devuelve en el mismo índice', async () => {
    jest.useFakeTimers();
    const lista = [fuerza('f1', HOY, 'Sentadilla'), cardio('k1', HOY), fuerza('f2', HOY, 'Press')];
    await montar(lista);
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Correr' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Correr' }));
    await vaciar();
    expect((await storage.cargarEntrenamientos()).map((r) => r.id)).toEqual(['f1', 'f2']);
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.getByText('Correr borrado')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Deshacer' }));
    await vaciar();
    const tras = await storage.cargarEntrenamientos();
    expect(tras.map((r) => r.id)).toEqual(['f1', 'k1', 'f2']);
    expect(tras[1]).toEqual(lista[1]);
    expect(screen.getByText('Correr · 30 min · 2,5 km')).toBeTruthy();
  });
});

describe('CA-4 (UI): la fuerza queda intacta en Entrenos', () => {
  test('«Ejercicios» vale 1, series y volumen no cambian; «Otra: Remo» no es récord ni tiene «Ver progreso»', async () => {
    await montar([cardio('k1', HOY, { actividad: 'otra', ejercicio: 'Remo' }), fuerza('f1', HOY, 'Remo')]);
    expect(screen.getByLabelText('Ejercicios: 1')).toBeTruthy();
    expect(screen.getByLabelText('Series: 2')).toBeTruthy();
    expect(screen.getByLabelText('Kilos movidos: 1000 kg')).toBeTruthy();
    expect(screen.getByText('Hoy · 1 ejercicio y 30 min de cardio')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Ver progreso de Remo' })).toHaveLength(1);
    expect(screen.queryByLabelText('Nuevo récord personal')).toBeNull();
  });

  test('editar la fuerza sigue abriendo Live Mode', async () => {
    await montar([fuerza('f1', HOY, 'Remo')]);
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Remo' })); // Spec 152: menú «…»
    await fireEvent.press(screen.getByRole('button', { name: 'Editar Remo' }));
    expect(screen.getByText('LIVE MODE ABIERTO')).toBeTruthy();
  });
});

describe('CA-9: Inicio y resumen del día', () => {
  test('el anillo de Entreno con solo cardio se llena y lo nombra; «Siguiente acción» no sugiere entrenar', async () => {
    await render(
      <MenuBienvenida
        fechaHoy={HOY}
        totalEjerciciosHoy={1}
        entrenamientos={[cardio('k1', HOY)]}
        resumenAnual={{}}
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
        onIrAHeatmap={jest.fn()}
        onAbrirConfiguracion={jest.fn()}
      />
    );
    await act(async () => {});
    const anillo = screen.getByLabelText('Entreno: 30 min de cardio. Abrir Entrenos');
    expect(within(anillo).getByTestId('anillo-progreso', { includeHiddenElements: true }).props['aria-valuenow']).toBe(100);
    expect(screen.getByRole('button', { name: 'Empezar ejercicio' })).toBeTruthy();
    expect(screen.queryByText(/Aún no entrenas hoy/)).toBeNull();
  });

  test('DaySummaryModal usa el mismo texto', async () => {
    await render(
      <DaySummaryModal
        visible
        fechaStr="2026-11-27"
        fechaHoy="2026-11-28"
        resumen={{ hasWorkout: true, entrenamientos: [cardio('k1', '2026-11-27'), fuerza('f1', '2026-11-27')] }}
        onClose={jest.fn()}
      />
    );
    expect(screen.getByText('1 ejercicio y 30 min de cardio')).toBeTruthy();
  });
});

