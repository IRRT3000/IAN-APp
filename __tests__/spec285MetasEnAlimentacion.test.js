/**
 * Spec 285: las metas de comida se cambian en Nutrición («Tus metas»), no en Configuración.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';
import { calcularMetaNutricional } from '../src/utils/metaNutricional';
import { STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import { usarMiercoles } from '../test-utils/relojFijo';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve(null)),
}));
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

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const META_PROPIA = { modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 };

// Miércoles fijo: ayer cae en la misma semana del selector.
usarMiercoles();

beforeEach(async () => {
  await AsyncStorage.clear();
});

const fila = () => screen.getByRole('button', { name: /^Calorías y macros:/ });

describe('Spec 285: apartado «Tus metas» en Nutrición', () => {
  test('CA-1: con perfil completo y meta automática muestra la meta y abre el editor', async () => {
    const auto = calcularMetaNutricional(PERFIL);
    await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} onRecalcularMetas={jest.fn()} />);
    await waitFor(() => expect(fila()).toBeTruthy());
    expect(screen.getByText('Tus metas')).toBeTruthy();
    expect(screen.getByText(`${auto.calorias} kcal · P ${auto.proteinas} g · C ${auto.carbohidratos} g · G ${auto.grasas} g`)).toBeTruthy();
    expect(screen.getByText(/^Agua .+ · Automática según tu perfil$/)).toBeTruthy();
    await fireEvent.press(fila());
    await act(async () => {});
    expect(screen.getByText('Meta diaria')).toBeTruthy();
  });

  test('CA-1: con meta propia dice «Propia»', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify(META_PROPIA));
    await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await waitFor(() => expect(screen.getByText('2000 kcal · P 150 g · C 200 g · G 60 g')).toBeTruthy());
    expect(screen.getByText(/^Agua .+ · Propia$/)).toBeTruthy();
  });

  test('CA-2: sin perfil ni meta propia, «Sin meta de calorías» y abre el editor', async () => {
    await render(<NutricionView comidasExternas={[]} perfilUsuario={null} onRecalcularMetas={jest.fn()} />);
    await waitFor(() => expect(fila()).toBeTruthy());
    expect(fila().props.accessibilityLabel ?? '').toMatch(/^Calorías y macros: Aún sin meta\. Agua .+ · Sin perfil completo$/);
    await fireEvent.press(fila());
    await act(async () => {});
    expect(screen.getByText('Meta diaria')).toBeTruthy();
  });

  test('CA-2: sin perfil pero con meta propia, muestra los números y «Propia»', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify(META_PROPIA));
    await render(<NutricionView comidasExternas={[]} perfilUsuario={null} />);
    await waitFor(() => expect(screen.getByText('2000 kcal · P 150 g · C 200 g · G 60 g')).toBeTruthy());
    expect(screen.getByText(/^Agua .+ · Propia$/)).toBeTruthy();
  });

  test('CA-3: «Recalcular mis metas» llama a onRecalcularMetas; sin perfil completo no aparece', async () => {
    const onRecalcularMetas = jest.fn();
    const { unmount } = await render(
      <NutricionView comidasExternas={[]} perfilUsuario={PERFIL} onRecalcularMetas={onRecalcularMetas} />
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'Recalcular mis metas' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Recalcular mis metas' }));
    expect(onRecalcularMetas).toHaveBeenCalledTimes(1);
    await unmount();

    await render(<NutricionView comidasExternas={[]} perfilUsuario={{ ...PERFIL, onboardingCompletado: false, alturaCm: null }} onRecalcularMetas={jest.fn()} />);
    await waitFor(() => expect(fila()).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Recalcular mis metas' })).toBeNull();
  });

  test('CA-5: en un día pasado el apartado sigue ahí', async () => {
    const d = new Date();
    const ayer = obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
    await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} onRecalcularMetas={jest.fn()} />);
    await act(async () => {});
    await fireEvent.press(
      screen.getByRole('radio', { name: new RegExp(`^${etiquetaFecha(ayer, { conAnio: false })}`) })
    );
    await waitFor(() => expect(fila()).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Recalcular mis metas' })).toBeTruthy();
  });
});

describe('Spec 285 (CA-4): Configuración sin «Recalcular mis metas»', () => {
  test('con perfil completo: «Editar perfil» sí, «Recalcular mis metas» no', async () => {
    await render(
      <PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} onRecalcularMetas={jest.fn()} />
    );
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Recalcular mis metas' })).toBeNull();
  });
});
