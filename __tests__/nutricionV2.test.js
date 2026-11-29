/**
 * Nutrición v2 (Spec 041, CA-2 y CA-3). La clave de Gemini se simula con un valor ficticio.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import * as alertas from '../src/utils/alertUtils';
import { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, cargarComidas, obtenerFechaLocal } from '../src/services/storage';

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
  it('con clave: título v2, sin jerga ni ISO, foto como principal', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
    await montar();
    expect(screen.getByRole('header', { name: 'Nutrición' })).toBeTruthy();
    expect(screen.queryByText(/Nutrición Editorial|Calibrado IA|Ojo Nutricional/)).toBeNull();
    expect(screen.queryByText(new RegExp(HOY))).toBeNull();
    expect(screen.getByRole('button', { name: 'Foto de la comida: escanear con la cámara' })).toBeTruthy();
    expect(screen.getByText('Foto de la comida')).toBeTruthy();
    expect(screen.queryByText(/necesitas una clave gratuita/)).toBeNull();
    // Spec 054: el vacío nombra la acción principal visible.
    expect(screen.getByText('Aún no hay comidas hoy. Pulsa «Foto de la comida» para registrar la primera.')).toBeTruthy();
  });

  it('sin clave: «Manual» pasa a principal y se avisa', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
    await montar();
    expect(screen.getByText('Para analizar fotos con IA necesitas una clave gratuita de Google.')).toBeTruthy();
    // El principal va antes que los secundarios en el árbol.
    const nombres = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);
    const iManual = nombres.indexOf('Manual: registrar comida a mano, sin foto');
    // Spec 115: sin clave, «Foto» es el botón de IA apagado (el nombre añade el motivo).
    const iCamara = nombres.indexOf('Foto de la comida: escanear con la cámara. No disponible: necesita tu clave de Gemini.');
    expect(iManual).toBeGreaterThanOrEqual(0);
    expect(iManual).toBeLessThan(iCamara);
  });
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

    const dias = screen.getAllByRole('radio').filter((r) => /noviembre|diciembre|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre/.test(r.props.accessibilityLabel || ''));
    await fireEvent.press(dias[5]);
    expect(screen.getByText(/^Viendo el /)).toBeTruthy();
    // Spec 051: el día pasado admite recientes; la confirmación dice a qué día va.
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir Pollo con arroz, 800 kilocalorías' }));
    expect(screen.getByText(/^Pollo con arroz · 800 kcal · el .+$/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByText(/· 1 comida$/)).toBeTruthy();
  });
});
