/** Specs 217 a 221 (ronda 9). */
import '../test-utils/setupComponentes';
import React from 'react';
import { Dimensions, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import ModalComidaManual from '../src/components/ModalComidaManual';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { guardarSesionActivaDraft as guardarDraftReal, obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const RUTINA = { id: 'r1', nombre: 'Prueba', indice: 0, ejercicios: [{ nombre: 'Press de banca', series: 3, repeticiones: 8 }] };
const casilla = (n) => screen.getByRole('checkbox', { name: `Serie ${n} hecha` });
const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);

beforeEach(() => AsyncStorage.clear());

const montarLive = async (props = {}) => {
  await render(
    <LiveModeModal visible ejercicioActivo={BANCA} rutinaEnCurso={RUTINA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} {...props} />
  );
  await screen.findByLabelText('Peso en kilogramos, serie 1');
  await act(async () => {});
};

describe('Spec 218: al marcar, la serie siguiente queda lista', () => {
  // Spec 280 (CA-6): antes la serie 3 quedaba vacía; ahora el peso baja en cascada.
  test('CA-1: la serie 2 (copia de la app sin peso) toma el peso, y la 3 también', async () => {
    await montarLive();
    expect(peso(2).props.value).toBe('');
    await fireEvent.changeText(peso(1), '60');
    await fireEvent.press(casilla(1));
    expect(casilla(1)).toBeChecked();
    expect(peso(2).props.value).toBe('60');
    expect(peso(3).props.value).toBe('60');
  });

  test('CA-1: no pisa un peso escrito y CA-4: desmarcar no cambia la siguiente', async () => {
    await montarLive();
    await fireEvent.changeText(peso(2), '55');
    await fireEvent.changeText(peso(1), '60');
    await fireEvent.press(casilla(1));
    expect(peso(2).props.value).toBe('55');
    await fireEvent.press(casilla(1));
    expect(casilla(1)).not.toBeChecked();
    expect(peso(2).props.value).toBe('55');
  });

  test('CA-3: en la web los ± pasan a la serie 2', async () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    try {
      await montarLive();
      await fireEvent.changeText(peso(1), '60');
      await fireEvent(peso(1), 'focus');
      expect(screen.getByRole('button', { name: '+2,5 kg: sumar a la serie 1' })).toBeTruthy();
      await fireEvent.press(casilla(1));
      expect(screen.getByRole('button', { name: '+2,5 kg: sumar a la serie 2' })).toBeTruthy();
    } finally {
      Platform.OS = original;
    }
  });
});

describe('Spec 219: en pantalla baja la nota va debajo de la tabla', () => {
  const conVentana = async (height) => {
    const real = Dimensions.get;
    jest.spyOn(Dimensions, 'get').mockImplementation((d) => ({ ...real(d), height, fontScale: 1, scale: 1 }));
    await render(<LiveModeModal visible ejercicioActivo={BANCA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} />);
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    await act(async () => {});
    const json = JSON.stringify(screen.toJSON());
    const res = json.indexOf('Añadir nota') < json.indexOf('Peso en kilogramos, serie 1');
    Dimensions.get.mockRestore();
    return res;
  };
  test('CA-1 y CA-2', async () => {
    expect(await conVentana(915)).toBe(true);
    await screen.unmount();
    expect(await conVentana(640)).toBe(false);
  });
});

describe('Spec 220: la fila del sueño dice lo que falta', () => {
  test('CA-1 a CA-3', async () => {
    const { rerender } = await render(<TarjetaCheckin checkinHoy={{ animo: 3 }} onGuardar={jest.fn()} />);
    expect(screen.getByRole('header', { name: '¿Cómo estás hoy?' })).toBeTruthy();
    expect(screen.getByText('Sin anotar')).toBeTruthy();
    await rerender(<TarjetaCheckin checkinHoy={{ animo: 3 }} onGuardar={jest.fn()} areas={['animo']} />);
    expect(screen.queryByText('Sin anotar')).toBeNull();
    await rerender(<TarjetaCheckin checkinHoy={{ suenoHoras: 7 }} onGuardar={jest.fn()} />);
    expect(screen.getByRole('header', { name: 'Falta tu ánimo de hoy' })).toBeTruthy();
    await rerender(<TarjetaCheckin checkinHoy={undefined} onGuardar={jest.fn()} />);
    expect(screen.queryByText('Sin anotar')).toBeNull();
    expect(screen.getByText('—')).toBeTruthy();
  });
});

describe('Spec 221: aviso de macros con salida', () => {
  test('CA-2: «Usar N kcal» iguala las calorías y el aviso se va', async () => {
    await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Prueba');
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '100');
    for (const campo of ['Proteínas en gramos', 'Carbohidratos en gramos', 'Grasas en gramos']) {
      await fireEvent.changeText(screen.getByLabelText(campo), '50');
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Usar 850 kcal como calorías' }));
    expect(screen.getByLabelText('Calorías en kilocalorías').props.value).toBe('850');
    expect(screen.queryByText(/^Tus macros suman/)).toBeNull();
  });
});

describe('Spec 217: anillo de Entreno «En curso»', () => {
  const PERFIL = { nombre: 'Ana', alturaCm: 165, pesoKgActual: 60, sexo: 'Mujer', objetivo: 'Mantenimiento', fechaNacimiento: '2004-01-01', onboardingCompletado: true };
  const hoy = obtenerFechaLocal();
  const montar = async () => {
    await render(
      <MenuBienvenida
        fechaHoy={hoy}
        entrenamientos={[{ id: 'a', ejercicio: 'Press de banca', fecha: hoy, creadoEn: 1, series: 1, repeticiones: 8, peso: 40 }]}
        totalEjerciciosHoy={1}
        resumenAnual={{}}
        perfilUsuario={PERFIL}
        datosCargados
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
      />
    );
    await act(async () => {});
  };
  test('CA-2: sin borrador, «Hecho»', async () => {
    await montar();
    expect(screen.getByRole('button', { name: /^Entreno: 1 ejercicio\. Abrir Entrenos/ })).toBeTruthy();
    expect(screen.queryByText('En curso')).toBeNull();
    expect(within(screen.getByTestId('anillo-celda-entreno', { includeHiddenElements: true })).getByTestId('anillo-cumplido', { includeHiddenElements: true })).toBeTruthy();
  });
  test('CA-1: con borrador, «En curso» y sin check', async () => {
    await guardarDraftReal({ ejercicio: 'Remo', seriesDetalle: [{ serie: 1, peso: '', repeticiones: '' }] });
    await montar();
    expect(screen.getByText('En curso')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Entreno: en curso, 1 ejercicio/ })).toBeTruthy();
    expect(within(screen.getByTestId('anillo-celda-entreno', { includeHiddenElements: true })).queryByTestId('anillo-cumplido', { includeHiddenElements: true })).toBeNull();
  });
});
