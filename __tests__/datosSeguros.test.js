/**
 * Spec 092: datos seguros en la UI (CA-2 a CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import ModalComidaManual from '../src/components/ModalComidaManual';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import AnilloProgreso from '../src/components/base/AnilloProgreso';
import { anunciarError } from '../src/utils/accesibilidad';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-2: series del modo en vivo', () => {
  const montar = async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal visible ejercicioActivo={EJERCICIO} onTerminarEjercicio={onTerminar} onDescartarEjercicio={jest.fn()} />
    );
    return onTerminar;
  };
  const escribir = async (peso, reps) => {
    await fireEvent.changeText(await screen.findByLabelText('Peso en kilogramos, serie 1'), peso);
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), reps);
  };
  const terminar = () => fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));

  test('«82,5» se guarda como 82,5 kg', async () => {
    const onTerminar = await montar();
    await escribir('82,5', '8');
    // Spec 106: el campo conserva la coma.
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('82,5');
    await terminar();
    expect(JSON.stringify(onTerminar.mock.calls[0])).toContain('"peso":82.5');
  });

  test('1001 kg muestra su mensaje, se anuncia una vez y no guarda', async () => {
    const onTerminar = await montar();
    await escribir('1001', '8');
    await terminar();
    expect(screen.getByText('Serie 1: el peso máximo es 1000 kg.')).toBeTruthy();
    expect(anunciarError).toHaveBeenCalledTimes(1);
    expect(onTerminar).not.toHaveBeenCalled();
  });

  test('201 reps muestra su mensaje y no guarda', async () => {
    const onTerminar = await montar();
    await escribir('50', '201');
    await terminar();
    expect(screen.getByText('Serie 1: el máximo es 200 repeticiones.')).toBeTruthy();
    expect(onTerminar).not.toHaveBeenCalled();
  });

  test('la serie 21 no se puede añadir', async () => {
    await montar();
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    for (let i = 0; i < 25; i += 1) {
      await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    }
    expect(screen.getByLabelText('Peso en kilogramos, serie 20')).toBeTruthy();
    expect(screen.queryByLabelText('Peso en kilogramos, serie 21')).toBeNull();
    expect(screen.getByText('Máximo 20 series')).toBeTruthy();
  });
});

describe('CA-3: campos de la comida', () => {
  const montar = async () => {
    const onGuardar = jest.fn(() => Promise.resolve());
    await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={onGuardar} />);
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Pollo');
    return onGuardar;
  };
  const guardar = () => screen.getByRole('button', { name: 'Guardar en mi día' });

  test('«12,5» se acepta', async () => {
    const onGuardar = await montar();
    await fireEvent.changeText(screen.getByLabelText('Proteínas en gramos'), '12,5');
    expect(guardar()).not.toBeDisabled();
    await fireEvent.press(guardar());
    expect(onGuardar.mock.calls[0][0].proteinas).toBe(12.5);
  });

  test.each([
    ['abc', 'Escribe un número'],
    ['-3', 'No puede ser negativo'],
    ['10001', 'Máximo 10 000 kcal'],
  ])('«%s» en calorías muestra «%s» y desactiva Guardar', async (texto, mensaje) => {
    const onGuardar = await montar();
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), texto);
    expect(screen.getByText(mensaje)).toBeTruthy();
    expect(guardar()).toBeDisabled();
    expect(anunciarError).toHaveBeenCalledTimes(1);
    await fireEvent.press(guardar());
    expect(onGuardar).not.toHaveBeenCalled();
  });

  test('más de 1000 g de un macro da error', async () => {
    await montar();
    await fireEvent.changeText(screen.getByLabelText('Grasas en gramos'), '1001');
    expect(screen.getByText('Máximo 1000 g')).toBeTruthy();
  });
});

describe('CA-4: minutos «Otro» del estudio', () => {
  const MATERIAS = [{ id: 'm1', nombre: 'Mate', categoria: 'Escuela', color: '#fff' }];
  test.each(['0', '12,5', '721'])('«%s» muestra el error y no guarda', async (texto) => {
    const onGuardar = jest.fn();
    await render(
      <SesionEstudioModal visible materias={MATERIAS} fechaSeleccionada="2026-11-28" onCerrar={jest.fn()} onGuardar={onGuardar} />
    );
    await fireEvent.press(screen.getByRole('radio', { name: '45 minutos' }));
    await fireEvent.changeText(screen.getByLabelText('Minutos, otro valor'), texto);
    expect(screen.getByText('Escribe minutos enteros entre 1 y 720.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Derivadas');
    await fireEvent.press(screen.getByRole('radio', { name: 'Comprensión: Bien' }));
    await fireEvent.changeText(screen.getByLabelText('Apuntes de la sesión'), 'Regla de la cadena y ejemplos.');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));
    expect(onGuardar).not.toHaveBeenCalled();
    expect(screen.getByText('Escribe minutos enteros entre 1 y 720.')).toBeTruthy();
  });
});

describe('CA-5: meta cumplida en Nutrición e Inicio', () => {
  const montarNutricion = async (calorias, proteinas, grasas = 90) => {
    const { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } = jest.requireActual('../src/services/storage');
    const NutricionView = require('../src/components/NutricionView').default;
    await AsyncStorage.setItem(
      STORAGE_KEY_META_NUTRICION,
      JSON.stringify({ modo: 'manual', calorias: 1740, proteinas: 100, carbohidratos: 200, grasas: 60 })
    );
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([
        { id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Comida', nombre: 'Pollo', calorias, proteinas, carbohidratos: 100, grasas, uriFoto: '' },
      ])
    );
    const perfil = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento', onboardingCompletado: true };
    return render(<NutricionView perfilUsuario={perfil} />);
  };
  const { colors: C } = require('../src/theme/tokens').TOKENS;
  const relleno = async (nombre) => {
    const barra = await screen.findByRole('progressbar', { name: nombre });
    return StyleSheet.flatten(barra.children[0].props.style).backgroundColor;
  };

  test('1890 de 1740 kcal (108 %) cuenta como cumplida', async () => {
    const { unmount } = await montarNutricion(1890, 40);
    expect(await relleno(/^Calorías: 1890 de 1740 kilocalorías, En tu rango \(\+150 kcal\)$/)).toBe(C.maqueta.areas.nutricion.acento);
    expect(screen.getByText('En tu rango (+150 kcal)')).toBeTruthy();
    expect(screen.queryByText('+150 kcal sobre la meta')).toBeNull();
    await unmount();
  });

  test('2000 de 1740 (115 %): sin salvia, con «+260 kcal sobre la meta»; proteína al 150 % cumplida; grasa por encima', async () => {
    const { unmount } = await montarNutricion(2000, 150);
    expect(await relleno(/^Calorías: 2000 de 1740/)).not.toBe(C.accent);
    expect(screen.getByText('+260 kcal sobre la meta')).toBeTruthy();
    // Spec 293 (CA-2): macros en una línea sin barras. La proteína (un mínimo) no avisa al pasarse; la grasa
    // 90 de 60 (150 %) es un rango: por encima, con su «+30 g».
    const linea = screen.getByTestId('linea-macros');
    expect(linea.props.accessibilityLabel).toMatch(/^Proteína 150 de 100 g, Carbos/);
    expect(linea.props.accessibilityLabel).toMatch(/Grasa 90 de 60 g, 30 g por encima de la meta$/);
    // Spec 302 (CA-6): las columnas se leen con la etiqueta del contenedor, así que su texto va oculto.
    expect(screen.getByText('+30 g', { includeHiddenElements: true })).toBeTruthy();
    await unmount();
  });

  // Spec 293 (CA-2): sin barras de macros ya no hay salvia ni check por macro; la línea no marca nada a la grasa al 97 %.
  test('Spec 184: grasa al 97 % (58 de 60) sin aviso de exceso', async () => {
    const { unmount } = await montarNutricion(1700, 120, 58);
    const linea = await screen.findByTestId('linea-macros');
    expect(linea.props.accessibilityLabel).toBe('Proteína 120 de 100 g, Carbos 100 de 200 g, Grasa 58 de 60 g');
    expect(screen.queryByRole('progressbar', { name: /^Proteínas/ })).toBeNull();
    await unmount();
  });

  test('anillo de Inicio: con cumplida=false no hay check aunque pase la meta', async () => {
    const { unmount, rerender } = await render(<AnilloProgreso valor={2000} meta={1740} cumplida={false} />);
    expect(screen.queryByTestId('anillo-cumplido', { includeHiddenElements: true })).toBeNull();
    await rerender(<AnilloProgreso valor={1890} meta={1740} cumplida />);
    expect(screen.getByTestId('anillo-cumplido', { includeHiddenElements: true })).toBeTruthy();
    await rerender(<AnilloProgreso valor={2000} meta={1740} />);
    expect(screen.getByTestId('anillo-cumplido', { includeHiddenElements: true })).toBeTruthy();
    await unmount();
  });
});
