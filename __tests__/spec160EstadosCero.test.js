/**
 * Spec 160: estados en cero que invitan a empezar.
 * CA-1 Nutrición sin comidas del día: una línea que invita a registrar (sin «0 kcal» ni macros en 0).
 * CA-2 Inicio: Ánimo y Sueño sin dato muestran «Anotar» apagado y tocar abre el check-in.
 * CA-3 Cada estado vacío se lee como acción con rol de botón.
 * CA-4 Con datos todo se ve como antes.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as sonidos from '../src/services/sonidos';
import NutricionView from '../src/components/NutricionView';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { TOKENS } from '../src/theme/tokens';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import {
  STORAGE_KEY_COMIDAS,
  STORAGE_KEY_META_NUTRICION,
  obtenerFechaLocal,
} from '../src/services/storage';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  pesoKgActual: 80,
  pesoKgBase: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};

const hace = (dias) => {
  const d = new Date();
  return obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - dias));
};
const comida = (id, fecha, calorias = 500) => ({
  id,
  fecha,
  tipo: 'Comida',
  nombre: 'Pollo',
  calorias,
  proteinas: calorias ? 40 : 0,
  carbohidratos: calorias ? 30 : 0,
  grasas: calorias ? 10 : 0,
  uriFoto: '',
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => jest.restoreAllMocks());

const montarNutricion = async () => {
  await render(<NutricionView perfilUsuario={PERFIL} />);
  await act(async () => {});
};

describe('CA-1 / CA-3: Nutrición sin comidas del día', () => {
  test('hoy: una línea-botón, sin «0 kcal» ni macros; la meta en pequeño', async () => {
    await montarNutricion();
    const accion = await screen.findByRole('button', { name: 'Registrar tu primera comida de hoy' });
    expect(within(accion).getByText('Registra tu primera comida de hoy')).toBeTruthy();
    expect(screen.getByText('Meta: 2000 kcal')).toBeTruthy();
    expect(screen.queryByText('0 / 2000 kcal')).toBeNull();
    expect(screen.queryByLabelText('Calorías del día: 0 kilocalorías')).toBeNull();
    expect(screen.queryByLabelText(/^Calorías: 0 de 2000 kilocalorías/)).toBeNull();
    expect(screen.queryByLabelText(/^Proteínas: 0 gramos/)).toBeNull();
    expect(screen.queryByText('0 / 150 g')).toBeNull();
    // El resto sigue: botón principal de registrar (Spec 293: «Anotar comida» en la barra fija) y el agua.
    expect(screen.getByRole('button', { name: 'Anotar comida' })).toBeTruthy();
  });

  test('tocar la línea abre lo mismo que el botón principal (Spec 293: la hoja «Anotar comida»)', async () => {
    await montarNutricion();
    await fireEvent.press(await screen.findByRole('button', { name: 'Registrar tu primera comida de hoy' }));
    expect(await screen.findByRole('header', { name: 'Anotar comida' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Manual: registrar comida a mano, sin foto' }));
    expect(await screen.findByLabelText('Nombre del plato, obligatorio')).toBeTruthy();
  });

  test('día pasado sin comidas: «Sin comidas este día», leído como acción', async () => {
    await montarNutricion();
    await fireEvent.press(
      screen.getByRole('radio', { name: new RegExp(`^${etiquetaFecha(hace(1), { conAnio: false })}`) })
    );
    const legible = etiquetaFecha(hace(1), { conAnio: false });
    const accion = await screen.findByRole('button', { name: `Sin comidas este día. Añadir comida a mano al ${legible}` });
    expect(within(accion).getByText('Sin comidas este día')).toBeTruthy();
    expect(screen.queryByText('Registra tu primera comida de hoy')).toBeNull();
  });

  test('sin meta: sin «Meta: N kcal»; sigue «Sin meta de calorías»', async () => {
    await AsyncStorage.removeItem(STORAGE_KEY_META_NUTRICION);
    await render(<NutricionView perfilUsuario={{ ...PERFIL, onboardingCompletado: false }} onCompletarPerfil={jest.fn()} />);
    await act(async () => {});
    expect(await screen.findByRole('button', { name: 'Registrar tu primera comida de hoy' })).toBeTruthy();
    expect(screen.getByText('Sin meta de calorías')).toBeTruthy();
    expect(screen.queryByText(/^Meta: \d+ kcal$/)).toBeNull();
  });
});

describe('CA-4: Nutrición con comidas se ve como antes', () => {
  test('con una comida: cifra, «X / meta kcal» y macros; sin la línea vacía', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify([comida('c1', obtenerFechaLocal())]));
    await montarNutricion();
    const heroe = await screen.findByRole('button', { name: 'Comiste 500 de 2000 kcal. Toca para ver lo que te queda' });
    expect(within(heroe).getByText('500')).toBeTruthy();
    expect(within(heroe).getByText('/ 2 000 kcal')).toBeTruthy();
    // Spec 302 (CA-6): las columnas se leen con la etiqueta del contenedor, así que su texto va oculto.
    expect(screen.getByText('40 / 150 g', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Registra tu primera comida de hoy')).toBeNull();
    expect(screen.queryByText('Meta: 2000 kcal')).toBeNull();
  });

  test('una comida de 0 kcal cuenta como registro: no hay estado vacío', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify([comida('c1', obtenerFechaLocal(), 0)]));
    await montarNutricion();
    const heroe = await screen.findByRole('button', { name: /^Comiste 0 de 2000 kcal/ });
    expect(within(heroe).getByText('0')).toBeTruthy();
    expect(screen.queryByText('Registra tu primera comida de hoy')).toBeNull();
  });
});

describe('CA-2 / CA-3 / CA-4: anillos de Ánimo y Sueño', () => {
  const montarInicio = async () => {
    await render(
      <MenuBienvenida
        fechaHoy={obtenerFechaLocal()}
        datosCargados
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={PERFIL}
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
        onIrAEstudio={jest.fn()}
        onIrAHeatmap={jest.fn()}
        onAbrirConfiguracion={jest.fn()}
        onAbrirEdicionPerfil={jest.fn()}
      />
    );
    await act(async () => {});
  };

  test('sin dato: «Anotar» apagado, se leen como acción y siguen los 6 anillos; Entreno conserva «–»', async () => {
    await montarInicio();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Anotar ánimo' })).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Anotar sueño' })).toBeTruthy();
    for (const clave of ['animo', 'sueno']) {
      const texto = within(screen.getByTestId(`anillo-celda-${clave}`)).getByText('Anotar');
      expect(StyleSheet.flatten(texto.props.style).color).toBe(TOKENS.colors.textMuted);
      expect(within(screen.getByTestId(`anillo-celda-${clave}`)).queryByText('–')).toBeNull();
    }
    expect(within(screen.getByTestId('anillo-celda-entreno')).getByText('–')).toBeTruthy();
    expect(screen.getAllByTestId(/^anillo-celda-/)).toHaveLength(6);
  });

  test('tocar «Anotar ánimo» abre el check-in; con dato vuelven la cifra y la etiqueta de siempre', async () => {
    await montarInicio();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Anotar ánimo' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar ánimo' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Ánimo: 4 de 5, Bien' }));
    expect(screen.getByRole('button', { name: 'Ánimo: 4 de 5, Bien. Registrar ánimo y sueño' })).toBeTruthy();
    const cifra = within(screen.getByTestId('anillo-celda-animo')).getByText('4');
    expect(StyleSheet.flatten(cifra.props.style).color).toBe(TOKENS.colors.textPrimary);
    expect(screen.getByRole('button', { name: 'Anotar sueño' })).toBeTruthy();
  });
});
