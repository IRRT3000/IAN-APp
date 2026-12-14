/**
 * Spec 074: paleta v3 «Grafito y salvia» en los componentes base (CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen, within } from '@testing-library/react-native';
import BarraProgreso from '../src/components/base/BarraProgreso';
import Boton from '../src/components/base/Boton';
import { TOKENS } from '../src/theme/tokens';

const C = TOKENS.colors;
const colorRelleno = () => {
  const barra = screen.getByRole('progressbar');
  const relleno = barra.children[0];
  return StyleSheet.flatten(relleno.props.style).backgroundColor;
};

describe('BarraProgreso con tono de dato', () => {
  test('en curso usa su tono; al cumplir pasa a salvia', async () => {
    const vista = await render(<BarraProgreso valor={50} meta={100} color={C.dato.proteina} etiquetaAccesible="Proteína" />);
    expect(colorRelleno()).toBe(C.dato.proteina);
    await vista.rerender(<BarraProgreso valor={100} meta={100} color={C.dato.proteina} etiquetaAccesible="Proteína" />);
    expect(colorRelleno()).toBe(C.accent);
  });

  test('sin color usa el blanco cálido', async () => {
    await render(<BarraProgreso valor={10} meta={100} etiquetaAccesible="X" />);
    expect(colorRelleno()).toBe(C.accentWhite);
  });
});

describe('Botón principal', () => {
  test('es salvia con texto oscuro', async () => {
    await render(<Boton variante="primario" texto="Empezar ejercicio" onPress={() => {}} />);
    const texto = screen.getByText('Empezar ejercicio');
    expect(StyleSheet.flatten(texto.props.style).color).toBe(C.onAccent);
  });
});

describe('Tonos de cada barra en Nutrición (CA-3)', () => {
  test('agua en azul niebla, macros agrupados y calorías en arena con texto de meta cumplida', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    const { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } = require('../src/services/storage');
    const NutricionView = require('../src/components/NutricionView').default;
    await AsyncStorage.clear();
    await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify({ modo: 'manual', calorias: 1000, proteinas: 100, carbohidratos: 100, grasas: 50 }));
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([{ id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Comida', nombre: 'Pollo', calorias: 1050, proteinas: 40, carbohidratos: 30, grasas: 10, uriFoto: '' }])
    );
    const perfil = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento', onboardingCompletado: true };
    const { unmount } = await render(<NutricionView perfilUsuario={perfil} />);
    const relleno = async (nombre) => {
      const barra = await screen.findByRole('progressbar', { name: nombre });
      return StyleSheet.flatten(barra.children[0].props.style).backgroundColor;
    };
    const macros = within(await screen.findByTestId('linea-macros'));
    expect(macros.getAllByRole('progressbar', { includeHiddenElements: true })).toHaveLength(3);
    expect(macros.queryAllByRole('progressbar')).toHaveLength(0);
    expect(await relleno(/^Agua:/)).toBe(C.maqueta.areas.agua.acento);
    expect(await relleno(/^Calorías: 1050 de 1000 kilocalorías, En tu rango \(\+50 kcal\)$/)).toBe(C.maqueta.areas.nutricion.acento);
    // Specs 092 y 111: 105 % está en rango y el mensaje incluye el exceso en una sola frase.
    expect(screen.getByText('En tu rango (+50 kcal)')).toBeTruthy();
    expect(screen.queryByText('En tu rango')).toBeNull();
    await unmount();
  });
});
