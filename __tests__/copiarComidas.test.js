/**
 * Copiar las comidas del día anterior (Spec 052, CA-3). La clave de Gemini se simula con un valor ficticio.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import * as alertas from '../src/utils/alertUtils';
import { anunciar } from '../src/utils/accesibilidad';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import { STORAGE_KEY_COMIDAS, cargarComidas, obtenerFechaLocal } from '../src/services/storage';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento' };
const hace = (dias) => {
  const d = new Date();
  return obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - dias));
};
const HOY = hace(0);
const comida = (id, fecha, nombre, tipo, calorias, extra = {}) => ({
  id,
  fecha,
  tipo,
  nombre,
  descripcion: nombre,
  calorias,
  proteinas: 0,
  carbohidratos: 0,
  grasas: 0,
  uriFoto: 'foto-local:original',
  detalles: 'Evaluación de la IA',
  ...extra,
});
// La lista guardada va de más nueva a más antigua: el desayuno se registró primero.
const DE_AYER = [
  comida('a2', hace(1), 'Pollo con arroz', 'Comida', 700, { proteinas: 40.5 }),
  comida('a1', hace(1), 'Avena', 'Desayuno', 350),
];
const sembrar = (comidas) => AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(comidas));
const montar = async () => {
  await render(<NutricionView perfilUsuario={PERFIL} />);
  await act(async () => {});
};
const botonCopiarAyer = () => screen.queryByRole('button', { name: 'Copiar comidas de ayer: 2 comidas a este día' });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
});
afterEach(() => jest.restoreAllMocks());

describe('Copiar comidas del día anterior', () => {
  it('con comidas ayer y ninguna hoy aparece el botón y al confirmar copia las 2 con sus tipos', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    await sembrar(DE_AYER);
    await montar();
    expect(screen.getByText('Copiar comidas de ayer (2)')).toBeTruthy();
    await fireEvent.press(botonCopiarAyer());
    const [titulo, mensaje, botones] = alerta.mock.calls[0];
    expect(titulo).toBe('Copiar comidas');
    expect(mensaje).toBe('¿Copiar 2 comidas (1050 kcal) de ayer a hoy?');
    await act(async () => {
      await botones.find((b) => b.text === 'Copiar').onPress();
    });
    const guardadas = await cargarComidas();
    expect(guardadas).toHaveLength(4);
    const deHoy = guardadas.filter((c) => c.fecha === HOY);
    // Mismo orden que el original: la más nueva primero.
    expect(deHoy.map((c) => `${c.nombre}/${c.tipo}`)).toEqual(['Pollo con arroz/Comida', 'Avena/Desayuno']);
    expect(deHoy[0]).toMatchObject({ calorias: 700, proteinas: 40.5, uriFoto: '', fotoUri: '', detalles: '' });
    expect(deHoy.every((c) => !['a1', 'a2'].includes(c.id))).toBe(true);
    expect(anunciar).toHaveBeenCalledWith('2 comidas copiadas');
    expect(sonidos.reproducirSonido).toHaveBeenCalledWith('exito');
    // Ya hay comidas hoy: el botón desaparece.
    expect(botonCopiarAyer()).toBeNull();
  });

  it('Spec 055: dos confirmaciones seguidas de «Copiar» dejan las comidas una sola vez', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    await sembrar(DE_AYER);
    await montar();
    // Dos toques rápidos: dos confirmaciones abiertas.
    await fireEvent.press(botonCopiarAyer());
    await fireEvent.press(botonCopiarAyer());
    expect(alerta).toHaveBeenCalledTimes(2);
    const copiar1 = alerta.mock.calls[0][2].find((b) => b.text === 'Copiar');
    const copiar2 = alerta.mock.calls[1][2].find((b) => b.text === 'Copiar');
    await act(async () => {
      await copiar1.onPress();
    });
    await act(async () => {
      await copiar2.onPress();
    });
    const guardadas = await cargarComidas();
    expect(guardadas).toHaveLength(4);
    expect(guardadas.filter((c) => c.fecha === HOY)).toHaveLength(2);
    expect(anunciar).toHaveBeenCalledWith('Este día ya tiene comidas');
  });

  it('con comidas hoy el botón no aparece', async () => {
    await sembrar([comida('h1', HOY, 'Ensalada', 'Cena', 200), ...DE_AYER]);
    await montar();
    expect(botonCopiarAyer()).toBeNull();
    expect(screen.queryByText(/^Copiar comidas/)).toBeNull();
  });

  it('cancelar no guarda nada', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    await sembrar(DE_AYER);
    await montar();
    await fireEvent.press(botonCopiarAyer());
    const cancelar = alerta.mock.calls[0][2].find((b) => b.text === 'Cancelar');
    expect(cancelar.onPress).toBeUndefined();
    expect(await cargarComidas()).toHaveLength(2);
  });

  it('en un día pasado de la tira copia el día anterior a ese día', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    const origen = hace(3);
    const destino = hace(2);
    await sembrar([comida('p1', origen, 'Tostadas', 'Desayuno', 300)]);
    await montar();
    expect(screen.queryByText(/^Copiar comidas/)).toBeNull();
    // Spec 141: la tira va de lunes a domingo; si ese día cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(destino);
    const legibleOrigen = etiquetaFecha(origen, { conAnio: false });
    expect(screen.getByText(`Copiar comidas del ${legibleOrigen.split(' de ')[0]} (1)`)).toBeTruthy();
    const corto = `del ${legibleOrigen}`.split(' de ')[0];
    await fireEvent.press(screen.getByRole('button', { name: `Copiar comidas ${corto}: 1 comida del ${legibleOrigen} a este día` }));
    const [, mensaje, botones] = alerta.mock.calls[0];
    expect(mensaje).toBe(
      `¿Copiar 1 comida (300 kcal) del ${legibleOrigen} al ${etiquetaFecha(destino, { conAnio: false })}?`
    );
    await act(async () => {
      await botones.find((b) => b.text === 'Copiar').onPress();
    });
    const copiada = (await cargarComidas()).find((c) => c.fecha === destino);
    expect(copiada).toMatchObject({ nombre: 'Tostadas', tipo: 'Desayuno', calorias: 300 });
  });

  it('si falla el guardado muestra el error y no guarda ninguna', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await sembrar(DE_AYER);
    await montar();
    await fireEvent.press(botonCopiarAyer());
    const copiar = alerta.mock.calls[0][2].find((b) => b.text === 'Copiar');
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('QuotaExceeded'));
    await act(async () => {
      await copiar.onPress();
    });
    expect(alerta.mock.calls[1][0]).toBe('Error al guardar');
    expect(await cargarComidas()).toHaveLength(2);
  });
});
