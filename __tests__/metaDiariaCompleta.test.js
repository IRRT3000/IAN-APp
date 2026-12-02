/**
 * Spec 073: calorías, macros y agua en un mismo bloque (CA-3, CA-4 y CA-5) y recalcular sin perder el agua propia.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MenuBienvenida from '../src/components/MenuBienvenida';
import NutricionView from '../src/components/NutricionView';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import * as storage from '../src/services/storage';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import { STORAGE_KEY_AGUA, cargarMetaNutricion, obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = obtenerFechaLocal();
const PERFIL = {
  nombre: 'Ian',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  sexo: 'Hombre',
  objetivo: 'Mantenimiento',
  fechaNacimiento: '1996-01-01',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-3: Nutrición, un solo bloque', () => {
  test('el agua va dentro de la meta diaria y sin selector propio', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [HOY]: 500 }));
    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    expect(await screen.findByText('500 ml de 2,5 L')).toBeTruthy();
    expect(screen.queryByLabelText('Cambiar meta de agua')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '+ 250 ml: añadir un vaso de agua' }));
    expect(await screen.findByText('750 ml de 2,5 L')).toBeTruthy();
    await unmount();
  });
});

describe('CA-4: editor de la meta diaria', () => {
  test('elegir 2,5 L guarda el agua y no toca las calorías automáticas', async () => {
    const aguaSpy = jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua');
    const metaSpy = jest.spyOn(storage, 'guardarMetaNutricion');
    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await screen.findByText('0 ml de 2,5 L');
    await fireEvent.press(screen.getByRole('button', { name: 'Editar meta diaria' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Agua: 2,5 litros' }));
    await act(async () => {
      await fireEvent.press(screen.getByLabelText('Guardar meta'));
    });
    expect(aguaSpy).toHaveBeenCalledWith(2500);
    expect(metaSpy).not.toHaveBeenCalled();
    expect(await screen.findByText('0 ml de 2,5 L')).toBeTruthy();
    expect((await cargarMetaNutricion()).modo).toBe('auto');
    await unmount();
  });

  test('«Usar meta automática» vuelve el agua a automática', async () => {
    await preferenciaMetaAgua.guardarMetaAgua(2000);
    const { unmount } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await screen.findByText('0 ml de 2 L');
    await fireEvent.press(screen.getByRole('button', { name: 'Editar meta diaria' }));
    await act(async () => {
      await fireEvent.press(await screen.findByLabelText('Usar meta automática'));
    });
    expect(await preferenciaMetaAgua.cargarMetaAgua()).toBeNull();
    expect(await screen.findByText('0 ml de 2,5 L')).toBeTruthy();
    await unmount();
  });
});

describe('CA-5: Inicio', () => {
  test('«Hoy» muestra el agua con su meta', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [HOY]: 1250 }));
    await render(
      <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} onIrAFitnessTracker={jest.fn()} onIrANutricion={jest.fn()} />
    );
    await waitFor(() => expect(screen.getByLabelText('Agua: 1,25 L de 2,5 L. Abrir Nutrición')).toBeTruthy());
  });

  test('sin perfil completo ni meta propia no inventa una meta', async () => {
    await render(
      <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={{ ...storage.PERFIL_USUARIO_BASE }} onIrAFitnessTracker={jest.fn()} onIrANutricion={jest.fn()} />
    );
    await waitFor(() => expect(screen.getByLabelText('Agua: 0 ml. Abrir Nutrición')).toBeTruthy());
  });
});

describe('Recalcular conserva la meta propia de agua', () => {
  test('con 3,5 L propios, guardar sin tocar el agua la deja en 3,5 L', async () => {
    await preferenciaMetaAgua.guardarMetaAgua(3500);
    const aguaSpy = jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua');
    jest.spyOn(storage, 'guardarPerfilCompletoUsuario').mockImplementation(async (p) => ({ ...PERFIL, ...p, onboardingCompletado: true }));
    jest.spyOn(storage, 'guardarMetaNutricion').mockResolvedValue({ modo: 'auto' });
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={PERFIL} onCerrar={jest.fn()} onCompletado={jest.fn()} />);
    await act(async () => {});
    for (let i = 0; i < 4; i += 1) {
      await fireEvent.press(screen.getByText('Continuar'));
      await act(async () => {});
    }
    expect(screen.getByLabelText('Agua: 3,5 litros')).toBeTruthy();
    await act(async () => {
      await fireEvent.press(screen.getByText('Guardar metas'));
    });
    expect(aguaSpy).toHaveBeenCalledWith(3500);
  });
});
