/**
 * Nutrición v2 (Spec 041, CA-2 y CA-3). La clave de Gemini se simula con un valor ficticio.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import * as alertas from '../src/utils/alertUtils';
import { STORAGE_KEY_AGUA, STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, cargarComidas, obtenerFechaLocal } from '../src/services/storage';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';
import { abrirHojaAnotar } from '../test-utils/anotarComida';

const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento' };
const HOY = obtenerFechaLocal();
const ayer = () => {
  const d = new Date();
  return obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
};

const sembrar = (comidas) => AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(comidas));
const montar = async () => {
  await render(<NutricionView perfilUsuario={PERFIL} />);
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => jest.restoreAllMocks());

describe('CA-2: encabezado y acción principal', () => {
  it('con clave: título v2, sin jerga ni ISO, «Anotar comida» como principal y la foto en su hoja', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
    await montar();
    expect(screen.getByRole('header', { name: 'Nutrición' })).toBeTruthy();
    expect(screen.queryByText(/Nutrición Editorial|Calibrado IA|Ojo Nutricional/)).toBeNull();
    expect(screen.queryByText(new RegExp(HOY))).toBeNull();
    expect(screen.getByRole('header', { name: 'Aún no hay comidas hoy.' })).toBeTruthy();
    const bloques = screen.getAllByTestId(/^(tira-dias|guia-vacio-nutricion|nutricion-sin-comidas|nutricion-tarjeta-agua)$/);
    expect(bloques.map((bloque) => bloque.props.testID)).toEqual([
      'tira-dias', 'guia-vacio-nutricion', 'nutricion-sin-comidas', 'nutricion-tarjeta-agua',
    ]);
    await abrirHojaAnotar();
    expect(screen.getByRole('button', { name: 'Foto de la comida: escanear con la cámara' })).toBeTruthy();
    expect(screen.getByText('Foto de la comida')).toBeTruthy();
    expect(screen.queryByText(/actívala gratis en Configuración/)).toBeNull();
  });

  it('sin clave: la hoja ofrece Foto y Galería apagadas, Manual y el aviso', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
    await montar();
    await abrirHojaAnotar();
    expect(screen.getByText('Para analizar fotos con IA, actívala gratis en Configuración.')).toBeTruthy();
    const nombres = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);
    expect(nombres).toContain('Manual: registrar comida a mano, sin foto');
    // Spec 115: sin clave, «Foto» es el botón de IA apagado (el nombre añade el motivo).
    expect(nombres).toContain('Foto de la comida: escanear con la cámara. No disponible: activa la IA gratis en Configuración.');
  });
});

it('sin comidas, Agua conserva sus controles y marca la meta cumplida en la tarjeta', async () => {
  await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [HOY]: 1500 }));
  await montar();
  const agua = within(screen.getByTestId('nutricion-tarjeta-agua'));
  expect(agua.queryByTestId('nutricion-agua-cumplida')).toBeNull();
  expect(agua.getByRole('button', { name: /^− 250 ml/ })).toBeEnabled();
  expect(agua.getByRole('button', { name: /^\+ 250 ml/ })).toBeEnabled();
  expect(agua.getByRole('button', { name: 'Otra cantidad de agua' })).toBeCollapsed();
  await fireEvent.press(agua.getByRole('button', { name: /^\+ 500 ml/ }));
  expect(agua.getByRole('progressbar', { name: 'Agua: 2 L de 2 L, meta cumplida' })).toBeTruthy();
  expect(agua.getByTestId('nutricion-agua-cumplida')).toBeTruthy();
});

describe('CA-3: recientes', () => {
  const PLATO_AYER = {
    id: 'r1',
    fecha: ayer(),
    tipo: 'Comida',
    nombre: 'Pollo con arroz',
    calorias: 800,
    proteinas: 40,
    carbohidratos: 90,
    grasas: 15,
    uriFoto: '',
  };

  it('al confirmar guarda una comida de hoy con el tipo elegido y los macros', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
    // Spec 071: una hoja con el momento del día en lugar de la alerta.
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    await sembrar([PLATO_AYER]);
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Pollo con arroz, 800 kilocalorías' }));
    expect(alerta).not.toHaveBeenCalled();
    expect(screen.getByText('Añadir comida')).toBeTruthy();
    expect(screen.getAllByText('Pollo con arroz · 800 kcal').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('radio', { name: 'Momento del día: Cena' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Añadir como Cena' }));
    });
    const guardadas = await cargarComidas();
    const nueva = guardadas.find((c) => c.fecha === HOY);
    expect(nueva).toMatchObject({ nombre: 'Pollo con arroz', tipo: 'Cena', calorias: 800, proteinas: 40, carbohidratos: 90, grasas: 15 });
    expect(nueva.uriFoto).toBe('');
  });

  it('cancelar no guarda nada y en un día pasado los recientes nombran ese día', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
    await sembrar([PLATO_AYER]);
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Pollo con arroz, 800 kilocalorías' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect((await cargarComidas()).filter((c) => c.fecha === HOY)).toHaveLength(0);

    // Spec 141: la tira va de lunes a domingo; si ayer cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(ayer());
    expect(screen.getByText(/^Viendo el /)).toBeTruthy();
    // Spec 051: el día pasado admite recientes; la confirmación dice a qué día va.
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Pollo con arroz, 800 kilocalorías' }));
    expect(screen.getByText(/^Pollo con arroz · 800 kcal · el .+$/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ver por momento' }));
    // Spec 293 (CA-5): la comida de ese día sale bajo su momento.
    expect(screen.getByRole('header', { name: 'Comida · 800 kcal' })).toBeTruthy();
  });
});
