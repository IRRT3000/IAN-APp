import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import { guardarMetaAgua } from '../src/services/preferenciaMetaAgua';
import { cargarVistaKcal, guardarVistaKcal } from '../src/services/preferenciaVistaKcal';
import { cargarAgua, cargarComidas, STORAGE_KEY_AGUA, STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import { aplicarTema, TOKENS } from '../src/theme/tokens';

const plano = (elemento) => StyleSheet.flatten(elemento.props.style);
const boton = (name) => screen.getByRole('button', { name });
const ocultos = { includeHiddenElements: true };

async function sembrar() {
  const fecha = obtenerFechaLocal();
  await AsyncStorage.multiSet([
    [STORAGE_KEY_COMIDAS, JSON.stringify([
      { id: 'avena', fecha, tipo: 'Desayuno', nombre: 'Avena con plátano', calorias: 420, proteinas: 22, carbohidratos: 60, grasas: 10 },
      { id: 'pollo', fecha, tipo: 'Comida', nombre: 'Pollo con arroz', calorias: 820, proteinas: 60, carbohidratos: 90, grasas: 25 },
    ])],
    [STORAGE_KEY_META_NUTRICION, JSON.stringify({ modo: 'manual', calorias: 2080, proteinas: 120, carbohidratos: 265, grasas: 65 })],
    [STORAGE_KEY_AGUA, JSON.stringify({ [fecha]: 2000 })],
  ]);
  await guardarMetaAgua(2000);
  await guardarVistaKcal('comidas');
  return fecha;
}

beforeEach(async () => AsyncStorage.clear());

test.each(['oscuro', 'claro'])('tarjetas, barras y acciones toman la paleta del tema %s', async (tema) => {
  aplicarTema(tema);
  const paleta = TOKENS.colors.maqueta;
  await sembrar();
  await render(<NutricionView />);
  const calorias = await screen.findByTestId('nutricion-tarjeta-calorias');
  const agua = screen.getByTestId('nutricion-tarjeta-agua');
  const comidas = screen.getByTestId('nutricion-tarjeta-comidas');
  for (const tarjeta of [calorias, agua]) {
    expect(plano(tarjeta)).toMatchObject({ backgroundColor: paleta.tarjeta, borderRadius: 21, padding: 18, marginTop: 16 });
    expect(plano(tarjeta).borderWidth ?? 0).toBe(0);
  }
  expect(plano(comidas)).toMatchObject({ backgroundColor: paleta.tarjeta, borderTopLeftRadius: 21, paddingTop: 18 });
  expect(within(comidas).getByText('1 240 kcal')).toBeTruthy();
  expect(within(calorias).getByText('/ 2 080 kcal')).toBeTruthy();
  const barraKcal = within(calorias).getByRole('progressbar', { name: /^Calorías:/ });
  const barraAgua = within(agua).getByRole('progressbar', { name: 'Agua: 2 L de 2 L, meta cumplida' });
  expect(plano(barraKcal)).toMatchObject({ height: 9, backgroundColor: paleta.pista });
  expect(plano(barraAgua)).toMatchObject({ height: 9, boxShadow: [{ color: paleta.brilloMetaAgua, offsetX: 0, offsetY: 0, blurRadius: 4 }] });
  expect(within(agua).getByTestId('nutricion-agua-cumplida')).toBeTruthy();
  const proteina = screen.getByTestId('nutricion-macro-proteinas', ocultos);
  const barraProteina = within(proteina).getByRole('progressbar', ocultos);
  expect(plano(barraProteina).height).toBe(6);
  expect(plano(barraProteina.children[0]).backgroundColor).toBe(paleta.macros.proteina);
  expect(plano(boton('Anotar comida'))).toMatchObject({ minHeight: 52, minWidth: 44, borderRadius: 13, backgroundColor: paleta.areas.nutricion.acento });
  expect(plano(boton('Buscar plato en la lista de platos comunes'))).toMatchObject({ minHeight: 52, minWidth: 44, backgroundColor: paleta.botonSecundario });
});

test('conserva el cambio de vista, las acciones de agua y el editor de cada registro', async () => {
  const fecha = await sembrar();
  await render(<NutricionView />);
  await fireEvent.press(await screen.findByRole('button', { name: /^Comiste 1240/ }));
  expect(await screen.findByRole('button', { name: /^Te quedan 840/ })).toBeTruthy();
  expect(await cargarVistaKcal()).toBe('quedan');

  const quitar = boton(/^− 250 ml/);
  expect(plano(quitar)).toMatchObject({ minHeight: 45, minWidth: 44 });
  await fireEvent.press(quitar);
  expect(await screen.findByText('1,75 L de 2 L')).toBeTruthy();
  await fireEvent.press(boton(/^\+ 250 ml/));
  expect(await screen.findByText('2 L de 2 L')).toBeTruthy();
  await fireEvent.press(boton('Otra cantidad de agua'));
  await fireEvent.changeText(screen.getByLabelText(/Otra cantidad de agua, en mililitros/), '125');
  await fireEvent.press(boton('Sumar esta cantidad de agua'));
  expect(await screen.findByText('2,13 L de 2 L')).toBeTruthy();
  expect((await cargarAgua())[fecha]).toBe(2125);

  await fireEvent.press(boton('Editar Avena con plátano'));
  expect(await screen.findByText('Editar comida')).toBeTruthy();
});

test('borrar actualiza el total de la tarjeta y Buscar abre su hoja', async () => {
  await sembrar();
  await render(<NutricionView />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Borrar Avena con plátano' }));
  const comidas = within(screen.getByTestId('nutricion-tarjeta-comidas'));
  expect(await comidas.findByText('820 kcal')).toBeTruthy();
  expect(await cargarComidas()).toEqual([expect.objectContaining({ id: 'pollo' })]);
  await fireEvent.press(boton('Buscar plato en la lista de platos comunes'));
  expect(await screen.findByText('Buscar plato')).toBeTruthy();
});
