/**
 * Spec 102, CA-1 a CA-4: «Foto» y «Galería» leen la clave al tocar; sin ella no abren nada y ofrecen Configuración
 * o registrar a mano. La clave se simula con un valor ficticio.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import NutricionView from '../src/components/NutricionView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import * as alertas from '../src/utils/alertUtils';
import { STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';
import { abrirHojaAnotar, elegirEnHojaAnotar, esperarTrasHoja } from '../test-utils/anotarComida';

const CLAVE_FICTICIA = 'clave-ficticia-de-prueba';
const PERFIL = {
  sexo: 'Hombre',
  pesoKgActual: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const TITULO = 'Activa la IA de IXN';
const MENSAJE =
  'Para que la IA lea la foto, actívala gratis en Configuración: solo necesitas una clave de Google. También puedes registrar la comida a mano.';
// Spec 115: sin clave, Foto y Galería son botones de IA apagados; su nombre añade el motivo.
const sinClave = (nombre) => `${nombre}. No disponible: activa la IA gratis en Configuración.`;
const AVISO_FIJO = 'Para analizar fotos con IA, actívala gratis en Configuración.';

let espiaAlerta;
let espiaClave;
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
  espiaClave = jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => jest.restoreAllMocks());

const montar = async (props = {}) => {
  const vista = await render(<NutricionView perfilUsuario={PERFIL} comidasExternas={[]} {...props} />);
  await act(async () => {});
  return vista;
};
const botonesDeAlerta = () => espiaAlerta.mock.calls[0][2];

describe('CA-1: Foto y Galería sin clave', () => {
  it.each([
    ['Foto', sinClave('Foto de la comida: escanear con la cámara')],
    ['Galería', sinClave('Galería: elegir foto de comida')],
  ])('%s: no abre nada y avisa con tres botones en orden', async (_, nombre) => {
    await montar();
    // Spec 293 (CA-7): Foto y Galería viven en la hoja «Anotar comida».
    await elegirEnHojaAnotar(nombre);
    await act(async () => {});
    expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO);
    expect(espiaAlerta.mock.calls[0][1]).toBe(MENSAJE);
    expect(botonesDeAlerta().map((b) => b.text)).toEqual(['Cancelar', 'Registrar a mano', 'Ir a Configuración']);
    expect(botonesDeAlerta()[0].style).toBe('cancel');
  });

  it('«Registrar a mano» abre el formulario manual vacío', async () => {
    await montar();
    await elegirEnHojaAnotar(sinClave('Foto de la comida: escanear con la cámara'));
    await act(async () => {});
    await act(async () => botonesDeAlerta()[1].onPress());
    const nombre = await waitFor(() => screen.getByLabelText('Nombre del plato, obligatorio'));
    expect(nombre.props.value).toBe('');
    expect(screen.getByLabelText('Calorías en kilocalorías').props.value).toBe('');
    expect(screen.getByRole('button', { name: 'Guardar en mi día' })).toBeTruthy();
  });

  it('«Ir a Configuración» llama a onAbrirConfiguracion una vez', async () => {
    const onAbrirConfiguracion = jest.fn();
    await montar({ onAbrirConfiguracion });
    await elegirEnHojaAnotar(sinClave('Galería: elegir foto de comida'));
    await act(async () => {});
    await act(async () => botonesDeAlerta()[2].onPress());
    await waitFor(() => expect(onAbrirConfiguracion).toHaveBeenCalledTimes(1));
  });

  it('doble toque mientras se lee la clave: una sola alerta', async () => {
    let resolver;
    await montar();
    espiaClave.mockImplementation(() => new Promise((r) => (resolver = r)));
    // Spec 293: la hoja se cierra en cada toque; el segundo llega al reabrirla mientras se lee la clave.
    await elegirEnHojaAnotar(sinClave('Foto de la comida: escanear con la cámara'));
    await elegirEnHojaAnotar(sinClave('Foto de la comida: escanear con la cámara'));
    await act(async () => resolver(null));
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
  });

  it('si leer la clave falla, se trata como sin clave', async () => {
    await montar();
    espiaClave.mockRejectedValue(new Error('almacén roto'));
    await elegirEnHojaAnotar(sinClave('Galería: elegir foto de comida'));
    await act(async () => {});
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO);
  });
});

describe('Spec 102: candado durante la acción', () => {
  it.each([
    ['cámara', 'Foto de la comida: escanear con la cámara', () => ImagePicker.launchCameraAsync],
    ['galería', 'Galería: elegir foto de comida', () => ImagePicker.launchImageLibraryAsync],
  ])('con clave, un segundo toque mientras la %s sigue abierta no lanza otra', async (_, nombre, lanzador) => {
    const abrir = lanzador();
    espiaClave.mockResolvedValue(CLAVE_FICTICIA);
    await montar();
    let cerrar;
    abrir.mockImplementationOnce(() => new Promise((r) => (cerrar = r)));
    // Spec 293: cada toque llega desde la hoja «Anotar comida», que se cierra al elegir.
    await elegirEnHojaAnotar(nombre);
    await act(async () => {});
    expect(abrir).toHaveBeenCalledTimes(1);
    await elegirEnHojaAnotar(nombre);
    await act(async () => {});
    expect(abrir).toHaveBeenCalledTimes(1);
    await act(async () => cerrar({ canceled: true }));
    // Al cerrarse la cámara o el selector, el candado se suelta.
    await elegirEnHojaAnotar(nombre);
    await act(async () => {});
    expect(abrir).toHaveBeenCalledTimes(2);
    expect(espiaAlerta).not.toHaveBeenCalled();
  });
});

describe('CA-2: con clave', () => {
  it('«Galería» abre el selector y no sale ninguna alerta', async () => {
    espiaClave.mockResolvedValue(CLAVE_FICTICIA);
    await montar();
    await elegirEnHojaAnotar('Galería: elegir foto de comida');
    await act(async () => {});
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    expect(espiaAlerta).not.toHaveBeenCalled();
  });

  it('la clave se borró con la app abierta: el toque lo detecta y la hoja pasa a «sin clave»', async () => {
    espiaClave.mockResolvedValue(CLAVE_FICTICIA);
    await montar();
    espiaClave.mockResolvedValue(null);
    await elegirEnHojaAnotar('Foto de la comida: escanear con la cámara');
    await act(async () => {});
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO);
    // Spec 293: al reabrir la hoja, Foto sale apagada y con el aviso.
    await abrirHojaAnotar();
    expect(screen.getByText(AVISO_FIJO)).toBeTruthy();
    expect(screen.getByRole('button', { name: sinClave('Foto de la comida: escanear con la cámara') })).toBeTruthy();
  });
});

describe('CA-3: clave nueva sin cambiar de pestaña', () => {
  // Spec 293: Foto vive en la hoja «Anotar comida»; se comprueba su estado con la hoja abierta.
  const FOTO = 'Foto de la comida: escanear con la cámara';
  it('al subir versionConfiguracion se relee la clave y la foto pasa a estar disponible', async () => {
    const { rerender } = await montar({ versionConfiguracion: 0 });
    await abrirHojaAnotar();
    expect(screen.queryByRole('button', { name: FOTO })).toBeNull();
    expect(screen.getByText(AVISO_FIJO)).toBeTruthy();
    espiaClave.mockResolvedValue(CLAVE_FICTICIA);
    await rerender(<NutricionView perfilUsuario={PERFIL} comidasExternas={[]} versionConfiguracion={1} />);
    await act(async () => {});
    expect(screen.getByRole('button', { name: FOTO })).toBeTruthy();
    expect(screen.queryByText(AVISO_FIJO)).toBeNull();
  });

  it('quien borró la clave ve la foto apagada al volver', async () => {
    espiaClave.mockResolvedValue(CLAVE_FICTICIA);
    const { rerender } = await montar({ versionConfiguracion: 0 });
    espiaClave.mockResolvedValue(null);
    await rerender(<NutricionView perfilUsuario={PERFIL} comidasExternas={[]} versionConfiguracion={1} />);
    await act(async () => {});
    await abrirHojaAnotar();
    expect(screen.queryByRole('button', { name: FOTO })).toBeNull();
    expect(screen.getByText(AVISO_FIJO)).toBeTruthy();
  });
});

describe('CA-4: aviso fijo', () => {
  it('sin clave y viendo hoy: texto nuevo y botón «Ir a Configuración»', async () => {
    const onAbrirConfiguracion = jest.fn();
    await montar({ onAbrirConfiguracion });
    // Spec 293: el aviso vive en la hoja «Anotar comida», que se cierra antes de ir a Configuración.
    await abrirHojaAnotar();
    expect(screen.getByText(AVISO_FIJO)).toBeTruthy();
    const ir = screen.getByRole('button', { name: 'Ir a Configuración para activar el análisis con IA' });
    await fireEvent.press(ir);
    await esperarTrasHoja();
    expect(onAbrirConfiguracion).toHaveBeenCalledTimes(1);
  });

  it('con clave no aparece', async () => {
    espiaClave.mockResolvedValue(CLAVE_FICTICIA);
    await montar();
    await abrirHojaAnotar();
    expect(screen.queryByText(AVISO_FIJO)).toBeNull();
    expect(screen.queryByRole('button', { name: /Ir a Configuración/ })).toBeNull();
  });

  it('en un día pasado no aparece', async () => {
    await montar();
    const d = new Date();
    const ayer = obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
    // Spec 141: la tira va de lunes a domingo; si ayer cae en la semana anterior, se cambia de semana.
    await pulsarDiaEnTira(ayer);
    await act(async () => {});
    await abrirHojaAnotar();
    expect(screen.queryByText(AVISO_FIJO)).toBeNull();
    expect(screen.queryByRole('button', { name: /Ir a Configuración/ })).toBeNull();
  });
});
