/**
 * Spec 071: el momento del día se elige al guardar (CA-2, CA-3, CA-4 y CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import * as gemini from '../src/services/gemini';
import * as sonidos from '../src/services/sonidos';
import NutricionView from '../src/components/NutricionView';
import ModalComidaManual from '../src/components/ModalComidaManual';
import { abrirHojaAnotar, elegirEnHojaAnotar } from '../test-utils/anotarComida';
import { STORAGE_KEY_COMIDAS, cargarComidas, obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento', onboardingCompletado: true };

// Solo se finge la fecha; los temporizadores siguen siendo reales (patrón de la Spec 061).
const fijarHora = (h, m = 0) => {
  jest.useFakeTimers({
    doNotFake: [
      'nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
      'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback',
      'hrtime', 'performance',
    ],
  });
  jest.setSystemTime(new Date(2026, 10, 28, h, m, 0));
};

const marcado = (tipo) => screen.queryByRole('radio', { name: `Momento del día: ${tipo}`, checked: true }) !== null;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('CA-2: sin chips antes de la foto', () => {
  test('Nutrición no muestra el selector de momento', async () => {
    fijarHora(9);
    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    // Spec 293 (CA-7): Galería vive en la hoja «Anotar comida».
    await abrirHojaAnotar();
    await waitFor(() => expect(screen.getByLabelText('Galería: elegir foto de comida')).toBeTruthy());
    expect(screen.queryByRole('radiogroup', { name: 'Tipo de comida' })).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Momento del día' })).toBeNull();
    await unmount();
  });
});

describe('CA-3: foto, momento en la revisión', () => {
  test('a las 20:00 sugiere Cena; elegir Snack guarda Snack', async () => {
    fijarHora(20);
    ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///cache/p.jpg', base64: 'PPPP' }] });
    jest.spyOn(gemini, 'analizarComidaConGemini').mockResolvedValue({ nombre: 'Tacos', calorias: 450, proteinas: 25, carbohidratos: 40, grasas: 18, detalles: '' });
    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await act(async () => {});
    // Spec 293 (CA-7): Galería vive en la hoja «Anotar comida».
    await elegirEnHojaAnotar('Galería: elegir foto de comida');
    await act(async () => {});
    expect(screen.queryByText('CENA')).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Momento del día' })).toBeNull();

    await fireEvent.press(screen.getByLabelText('Analizar con IA'));
    await act(async () => {});
    expect(screen.getByText('Momento del día')).toBeTruthy();
    expect(marcado('Cena')).toBe(true);
    await fireEvent.press(screen.getByRole('radio', { name: 'Momento del día: Snack' }));
    await act(async () => {
      await fireEvent.press(screen.getByLabelText('Guardar en mi día'));
    });
    await waitFor(async () => expect((await cargarComidas()).length).toBe(1));
    const [comida] = await cargarComidas();
    expect(comida).toMatchObject({ nombre: 'Tacos', tipo: 'Snack' });
    await unmount();
  });
});

describe('CA-4: manual', () => {
  test.each([
    [8, 'Desayuno'],
    [14, 'Comida'],
  ])('a las %i:00 una comida nueva arranca en %s', async (hora, esperado) => {
    fijarHora(hora);
    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await elegirEnHojaAnotar('Manual: registrar comida a mano, sin foto');
    await screen.findByLabelText('Nombre del plato, obligatorio');
    expect(marcado(esperado)).toBe(true);
    await unmount();
  });

  test('al editar una Cena se queda en Cena', async () => {
    fijarHora(8);
    const { unmount } = await render(
      <ModalComidaManual visible comidaInicial={{ id: 'c1', nombre: 'Sopa', tipo: 'Cena', calorias: 200 }} tipoInicial="Desayuno" onCerrar={jest.fn()} onGuardar={jest.fn()} />
    );
    expect(marcado('Cena')).toBe(true);
    await unmount();
  });
});

describe('CA-5: recientes', () => {
  test('Spec 203: la hoja arranca con el momento original (Cena) y guarda el momento elegido', async () => {
    fijarHora(14);
    const ayer = new Date(2026, 10, 27);
    const fechaAyer = obtenerFechaLocal(ayer);
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([{ id: 'r1', nombre: 'Ensalada', tipo: 'Cena', calorias: 300, proteinas: 10, carbohidratos: 20, grasas: 12, fecha: fechaAyer, uriFoto: '' }])
    );
    const { unmount } = await render(<NutricionView perfilUsuario={PERFIL} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Añadir Ensalada, 300 kilocalorías' }));
    expect(marcado('Cena')).toBe(true);
    await fireEvent.press(screen.getByRole('radio', { name: 'Momento del día: Snack' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Añadir como Snack' }));
    });
    await waitFor(async () => expect((await cargarComidas()).filter((c) => c.fecha === obtenerFechaLocal()).length).toBe(1));
    const nueva = (await cargarComidas()).find((c) => c.fecha === obtenerFechaLocal());
    expect(nueva.tipo).toBe('Snack');
    await unmount();
  });
});
