/**
 * Spec 078: botón «+» de registro rápido (CA-1 a CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import NutricionView from '../src/components/NutricionView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as storage from '../src/services/storage';
import * as alertas from '../src/utils/alertUtils';
import { STORAGE_KEY_AGUA, guardarMetaNutricion, obtenerFechaLocal } from '../src/services/storage';
import {
  ESTADO_NAVEGACION_INICIAL,
  destinoDeRegistro,
  navegarA,
  registrarRapido,
} from '../src/utils/registroRapido';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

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

describe('CA-4: navegación con la marca del formulario', () => {
  test('cada tipo lleva a su vista y marca su formulario', () => {
    expect(destinoDeRegistro('comida')).toEqual({ vista: 'nutricion', formulario: 'comida' });
    expect(destinoDeRegistro('entreno')).toEqual({ vista: 'tracker', formulario: null });
    expect(destinoDeRegistro('peso')).toEqual({ vista: 'fisico', formulario: 'peso' });
    expect(destinoDeRegistro('estudio')).toEqual({ vista: 'estudio', formulario: 'estudio' });
    expect(destinoDeRegistro('toString')).toBeNull();
    expect(destinoDeRegistro(undefined)).toBeNull();
  });

  test('Spec 176 (CA-1): «planes» va a Entrenos con la marca de abrir Rutinas', () => {
    expect(registrarRapido(ESTADO_NAVEGACION_INICIAL, 'planes')).toEqual({ vista: 'tracker', formulario: 'planes' });
  });
  test('registrarRapido marca y navegarA borra la marca', () => {
    const conMarca = registrarRapido(ESTADO_NAVEGACION_INICIAL, 'estudio');
    expect(conMarca).toEqual({ vista: 'estudio', formulario: 'estudio' });
    expect(navegarA(conMarca, 'bienvenida')).toEqual({ vista: 'bienvenida', formulario: null });
    // Volver a la misma pestaña por la barra tampoco conserva la marca.
    expect(navegarA(conMarca, 'estudio')).toEqual({ vista: 'estudio', formulario: null });
  });

  test('un tipo desconocido no cambia nada', () => {
    const estado = { vista: 'fisico', formulario: null };
    expect(registrarRapido(estado, 'otro')).toBe(estado);
    // Tocar la pestaña activa no cambia el estado (no vuelve a renderizar App).
    expect(navegarA(estado, 'fisico')).toBe(estado);
  });
});

const montarInicio = async (props = {}) => {
  const onRegistrar = jest.fn();
  await render(
    <MenuBienvenida
      fechaHoy={obtenerFechaLocal()}
      entrenamientos={[]}
      resumenAnual={{}}
      perfilUsuario={PERFIL}
      onIrAFitnessTracker={jest.fn()}
      onIrANutricion={jest.fn()}
      onRegistrar={onRegistrar}
      {...props}
    />
  );
  await act(async () => {});
  return onRegistrar;
};

describe('CA-1: botón «+» y hoja', () => {
  test('abre la hoja y cada fila llama a onRegistrar con su tipo', async () => {
    const onRegistrar = await montarInicio();
    for (const [nombre, tipo] of [
      [/^Comida: foto o a mano/, 'comida'],
      [/^Entreno: empieza o sigue/, 'entreno'],
      [/^Peso: anota tu peso/, 'peso'],
      [/^Estudio: registra una sesión/, 'estudio'],
    ]) {
      await fireEvent.press(screen.getByRole('button', { name: 'Registrar algo' }));
      expect(screen.getByRole('header', { name: 'Registrar' })).toBeTruthy();
      expect(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' })).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: nombre }));
      expect(onRegistrar).toHaveBeenLastCalledWith(tipo);
      // La hoja se cierra al elegir.
      expect(screen.queryByRole('header', { name: 'Registrar' })).toBeNull();
    }
  });

  test('sin onRegistrar no hay botón', async () => {
    await montarInicio({ onRegistrar: undefined });
    expect(screen.queryByRole('button', { name: 'Registrar algo' })).toBeNull();
  });
});

describe('CA-2: agua desde la hoja', () => {
  const abrirHoja = async () => {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [obtenerFechaLocal()]: 1000 }));
    await guardarMetaNutricion({ modo: 'manual', calorias: 2000, proteinas: 100, carbohidratos: 200, grasas: 60 });
    await montarInicio();
    await waitFor(() => expect(screen.getByRole('button', { name: /^Agua: 1 L de 2,5 L/ })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar algo' }));
  };

  test('«+ 250 ml» suma, muestra «Sumaste 250 ml» y actualiza el anillo', async () => {
    await abrirHoja();
    expect(screen.getByLabelText('Agua de hoy: 1 L de 2,5 L')).toBeTruthy();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' }));
    });
    expect((await storage.cargarAgua())[obtenerFechaLocal()]).toBe(1250);
    expect(screen.getByText('Sumaste 250 ml')).toBeTruthy();
    expect(screen.getByLabelText('Agua de hoy: 1,25 L de 2,5 L')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Agua: 1,25 L de 2,5 L/ })).toBeTruthy();
  });

  test('Spec 197 (CA-3): «Deshacer» en la hoja quita lo sumado una sola vez', async () => {
    let idAviso = null;
    const quitar = require('../src/utils/deshacer').suscribirDeshacer((a) => {
      if (a) idAviso = a.id;
    });
    await abrirHoja();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' }));
    });
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Deshacer: Sumaste 250 ml' }));
    });
    expect((await storage.cargarAgua())[obtenerFechaLocal()]).toBe(1000);
    expect(screen.queryByText('Sumaste 250 ml')).toBeNull();
    expect(screen.getByLabelText('Agua de hoy: 1 L de 2,5 L')).toBeTruthy();
    // El aviso de App se cerró: su «Deshacer» ya no está pendiente ni resta otra vez.
    expect(idAviso).not.toBeNull();
    const { deshacerPendiente } = require('../src/utils/deshacer');
    let resultado;
    await act(async () => {
      resultado = await deshacerPendiente(idAviso);
    });
    expect(resultado).toBe(false);
    expect((await storage.cargarAgua())[obtenerFechaLocal()]).toBe(1000);
    quitar();
  });

  test('Spec 197: deshacer desde el aviso de App y luego en la hoja no resta dos veces', async () => {
    const { deshacerPendiente, suscribirDeshacer } = require('../src/utils/deshacer');
    let idAviso = null;
    const quitar = suscribirDeshacer((a) => {
      if (a) idAviso = a.id;
    });
    await abrirHoja();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' }));
    });
    await act(async () => {
      expect(await deshacerPendiente(idAviso)).toBe(true);
    });
    quitar();
    expect((await storage.cargarAgua())[obtenerFechaLocal()]).toBe(1000);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Deshacer: Sumaste 250 ml' }));
    });
    expect((await storage.cargarAgua())[obtenerFechaLocal()]).toBe(1000);
    expect(screen.queryByText('Sumaste 250 ml')).toBeNull();
  });

  test('si falla, avisa y el agua no cambia', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(storage, 'sumarAgua').mockRejectedValue(new Error('disco'));
    await abrirHoja();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: '250 ml: sumar un vaso de agua' }));
    });
    expect(alerta).toHaveBeenCalledWith('No se pudo guardar el agua', expect.any(String));
    expect(screen.queryByText('Sumaste 250 ml')).toBeNull();
    expect(screen.getByLabelText('Agua de hoy: 1 L de 2,5 L')).toBeTruthy();
  });
});

describe('CA-3: el formulario se abre al llegar', () => {
  test('Estudio abre «Nueva sesión» solo con la marca', async () => {
    const props = {
      sesionesExternas: [],
      materiasExternas: [{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }],
      datosCargados: true,
      onSesionesActualizadas: jest.fn(),
      onMateriasActualizadas: jest.fn(),
    };
    const vista = await render(<EstudioConCrono {...props} abrirAlEntrar />);
    await act(async () => {});
    expect(screen.getByText('Nueva Sesión de Estudio')).toBeTruthy();
    await vista.unmount();
    await render(<EstudioConCrono {...props} />);
    await act(async () => {});
    expect(screen.queryByText('Nueva Sesión de Estudio')).toBeNull();
  });

  test('Nutrición abre el formulario manual solo con la marca', async () => {
    const vista = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} abrirAlEntrar />);
    await act(async () => {});
    expect(screen.getByRole('header', { name: 'Registrar comida' })).toBeTruthy();
    await vista.unmount();
    await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await act(async () => {});
    expect(screen.queryByRole('header', { name: 'Registrar comida' })).toBeNull();
  });

  test('Físico abre «Anotar peso» solo con la marca', async () => {
    const props = { cambiosExternos: [], entrenamientosHoy: [], comidasHoy: [], perfilExterno: PERFIL, perfilUsuario: PERFIL };
    const vista = await render(<CambioFisicoView {...props} abrirAlEntrar />);
    await act(async () => {});
    expect(screen.getByRole('header', { name: 'Anotar peso' })).toBeTruthy();
    await vista.unmount();
    await render(<CambioFisicoView {...props} />);
    await act(async () => {});
    expect(screen.queryByRole('header', { name: 'Anotar peso' })).toBeNull();
  });
});
