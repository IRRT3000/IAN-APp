/**
 * Spec 103 (RF-6): «Borrar todos los datos». CA-8 servicio, CA-9 interfaz y CA-10 App tras borrar.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

// Doble de expo-file-system: carpetas con `exists`/`delete` y una caché vacía.
const fs = { borradas: [], fallarBorrado: false, existe: true };
jest.mock('expo-file-system', () => {
  class Directory {
    constructor(...partes) {
      this.ruta = partes.join('/');
    }
    get exists() {
      return fs.existe;
    }
    delete() {
      if (fs.fallarBorrado) throw new Error('sin permiso');
      fs.borradas.push(this.ruta);
    }
    list() {
      return [];
    }
  }
  return { Directory, File: class {}, Paths: { document: 'doc', cache: 'cache' } };
});
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

/* eslint-disable import/first */
import { borrarTodosLosDatos, PREFIJO_CLAVES_APP } from '../src/services/borrarTodo';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as deshacer from '../src/utils/deshacer';
import * as borrarTodo from '../src/services/borrarTodo';
import * as accesibilidad from '../src/utils/accesibilidad';
import { CLAVE_PREFERENCIAS, obtenerSonidosActivos } from '../src/services/sonidos';
import { hapticosActivos } from '../src/services/preferenciaHapticos';
import { cargarPreferenciasPantalla } from '../src/services/preferenciasPantalla';
import { obtenerEstadoPantalla } from '../src/utils/estadoPantalla';
import SeccionBorrarDatos, {
  MENSAJE_ERROR_BORRADO,
  MENSAJE_SEGURO,
  TEXTO_DATOS_BORRADOS,
  TITULO_CONFIRMAR_BORRADO,
  TITULO_ERROR_BORRADO,
  TITULO_SEGURO,
  mensajeConfirmarBorrado,
} from '../src/components/configuracion/SeccionBorrarDatos';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';
import App from '../App';
import { guardarPerfilCompletoUsuario, guardarEntrenamiento, obtenerFechaLocal } from '../src/services/storage';
/* eslint-enable import/first */

const CLAVES_APP = {
  '@fitness_tracker_entrenamientos_v1': '[]',
  '@fitness_tracker_sesiones_estudio_v1:2026-11': '[]',
  '@fitness_tracker_foto_v1:123-a': 'data:image/jpeg;base64,AAAA',
  [CLAVE_PREFERENCIAS]: JSON.stringify({ sonidos: false, hapticos: false, tamanoTexto: 'muy_grande', quitarAnimaciones: true }),
  '@fitness_tracker_gemini_api_key_web': 'CLAVE_FALSA',
};
const AJENAS = { otra_app_clave: 'x', '@otra:dato': 'y' };

const sembrar = async () => {
  await AsyncStorage.multiSet(Object.entries({ ...CLAVES_APP, ...AJENAS }));
};

const plataformaOriginal = Platform.OS;
beforeEach(async () => {
  await AsyncStorage.clear();
  fs.borradas = [];
  fs.fallarBorrado = false;
  fs.existe = true;
});
afterEach(() => {
  Platform.OS = plataformaOriginal;
  jest.restoreAllMocks();
});

describe('CA-8: borrarTodosLosDatos', () => {
  test('borra solo las claves con el prefijo de la app y deja las ajenas', async () => {
    await sembrar();
    await cargarPreferenciasPantalla();
    expect(obtenerEstadoPantalla().tamanoTexto).toBe('muy_grande');
    const resultado = await borrarTodosLosDatos();
    expect((await AsyncStorage.getAllKeys()).sort()).toEqual(['@otra:dato', 'otra_app_clave']);
    expect(PREFIJO_CLAVES_APP).toBe('@fitness_tracker_');
    expect(resultado).toEqual({ fotosBorradas: true, claveBorrada: true });
    // Paso 6: las preferencias en memoria vuelven a sus valores por defecto.
    expect(obtenerEstadoPantalla()).toEqual({ tamanoTexto: 'normal', quitarAnimaciones: false });
    expect(obtenerSonidosActivos()).toBe(true);
    expect(hapticosActivos()).toBe(true);
  });

  test('confirma el «Deshacer» pendiente antes de borrar las claves', async () => {
    await sembrar();
    const orden = [];
    const onConfirmar = jest.fn(() => orden.push('onConfirmar'));
    deshacer.ofrecerDeshacer({ texto: 'Comida borrada', onDeshacer: jest.fn(), onConfirmar });
    const confirmarReal = deshacer.confirmarPendiente;
    jest.spyOn(deshacer, 'confirmarPendiente').mockImplementation(async (...args) => {
      orden.push('confirmarPendiente');
      return confirmarReal(...args);
    });
    // El mock de AsyncStorage ya es un jest.fn: se envuelve una sola llamada con su implementación.
    const multiRemoveReal = AsyncStorage.multiRemove.getMockImplementation();
    AsyncStorage.multiRemove.mockImplementationOnce(async (...args) => {
      orden.push('multiRemove');
      return multiRemoveReal(...args);
    });
    await borrarTodosLosDatos();
    expect(orden.indexOf('confirmarPendiente')).toBeLessThan(orden.indexOf('multiRemove'));
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(orden.indexOf('onConfirmar')).toBeLessThan(orden.indexOf('multiRemove'));
  });

  test('en nativo borra la clave de Gemini y la carpeta fotos', async () => {
    Platform.OS = 'android';
    await sembrar();
    const eliminar = jest.spyOn(apiKeyStorage, 'eliminarApiKeyGemini').mockResolvedValue(true);
    await borrarTodosLosDatos();
    expect(eliminar).toHaveBeenCalledTimes(1);
    expect(fs.borradas).toEqual(['doc/fotos']);
  });

  test('si multiRemove lanza, la promesa se rechaza y no se tocan las fotos', async () => {
    Platform.OS = 'android';
    await sembrar();
    AsyncStorage.multiRemove.mockRejectedValueOnce(new Error('disco'));
    const eliminar = jest.spyOn(apiKeyStorage, 'eliminarApiKeyGemini').mockResolvedValue(true);
    await expect(borrarTodosLosDatos()).rejects.toThrow('disco');
    expect(fs.borradas).toEqual([]);
    expect(eliminar).not.toHaveBeenCalled();
  });

  test('si borrar la carpeta o la clave falla, se resuelve y el resultado lo dice', async () => {
    Platform.OS = 'android';
    await sembrar();
    fs.fallarBorrado = true;
    jest.spyOn(apiKeyStorage, 'eliminarApiKeyGemini').mockResolvedValue(false);
    await expect(borrarTodosLosDatos()).resolves.toEqual({
      fotosBorradas: false,
      claveBorrada: false,
    });
    expect((await AsyncStorage.getAllKeys()).sort()).toEqual(['@otra:dato', 'otra_app_clave']);
  });
});

// Spec 251: «Borrar todos los datos» vive en «Más opciones», plegado al abrir Configuración.
const abrirMasOpciones = async () => {
  if (screen.queryByRole('button', { name: 'Borrar todos los datos' })) return;
  await fireEvent.press(await screen.findByRole('button', { name: /^Más opciones:/ }));
};

describe('CA-9: interfaz de «Borrar todos los datos»', () => {
  /** Alert.alert de nativo: guarda cada llamada para pulsar sus botones. */
  const capturarAlertas = () => {
    const alertas = [];
    jest.spyOn(Alert, 'alert').mockImplementation((titulo, mensaje, botones) => alertas.push({ titulo, mensaje, botones }));
    return alertas;
  };
  const pulsarBoton = async (alerta, texto) => {
    const boton = alerta.botones.find((b) => b.text === texto);
    await act(async () => {
      await boton.onPress?.();
    });
    return boton;
  };

  test('primera y segunda confirmación en orden; «Borrar todo» borra una vez aunque se toque dos veces', async () => {
    const alertas = capturarAlertas();
    const anunciar = jest.spyOn(accesibilidad, 'anunciar');
    let terminar;
    const borrar = jest.spyOn(borrarTodo, 'borrarTodosLosDatos').mockImplementation(
      () => new Promise((r) => (terminar = () => r({ fotosBorradas: true, claveBorrada: true })))
    );
    const onBorrado = jest.fn();
    await render(<SeccionBorrarDatos onBorrado={onBorrado} />);
    await abrirMasOpciones();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar todos los datos' }));

    expect(alertas).toHaveLength(1);
    expect(alertas[0].titulo).toBe(TITULO_CONFIRMAR_BORRADO);
    expect(alertas[0].mensaje).toBe(mensajeConfirmarBorrado(false));
    expect(alertas[0].mensaje).toMatch(/de este teléfono/);
    expect(mensajeConfirmarBorrado(true)).toMatch(/de este navegador/);
    expect(alertas[0].botones.map((b) => [b.text, b.style])).toEqual([
      ['Cancelar', 'cancel'],
      ['Continuar', 'destructive'],
    ]);

    await pulsarBoton(alertas[0], 'Continuar');
    expect(alertas).toHaveLength(2);
    expect(alertas[1].titulo).toBe(TITULO_SEGURO);
    expect(alertas[1].mensaje).toBe(MENSAJE_SEGURO);
    expect(alertas[1].botones.map((b) => [b.text, b.style])).toEqual([
      ['Cancelar', 'cancel'],
      ['Borrar todo', 'destructive'],
    ]);

    const boton = alertas[1].botones.find((b) => b.text === 'Borrar todo');
    await act(async () => {
      boton.onPress();
      boton.onPress();
    });
    expect(borrar).toHaveBeenCalledTimes(1);
    await act(async () => terminar());
    expect(onBorrado).toHaveBeenCalledTimes(1);
    expect(onBorrado).toHaveBeenCalledWith(expect.objectContaining({ ok: true }));
    // El anuncio sale después de cerrar Configuración, no en el mismo tick.
    expect(anunciar).not.toHaveBeenCalledWith(TEXTO_DATOS_BORRADOS);
    await waitFor(() => expect(anunciar).toHaveBeenCalledWith(TEXTO_DATOS_BORRADOS));
  });

  test('«Cancelar» no borra nada', async () => {
    const alertas = capturarAlertas();
    const borrar = jest.spyOn(borrarTodo, 'borrarTodosLosDatos');
    await render(<SeccionBorrarDatos onBorrado={jest.fn()} />);
    await abrirMasOpciones();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar todos los datos' }));
    await pulsarBoton(alertas[0], 'Cancelar');
    expect(alertas).toHaveLength(1);
    await abrirMasOpciones();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar todos los datos' }));
    await pulsarBoton(alertas[1], 'Continuar');
    await pulsarBoton(alertas[2], 'Cancelar');
    expect(borrar).not.toHaveBeenCalled();
  });

  test('si falla, sale la alerta de error, no se anuncia el éxito y se avisa igual a onBorrado', async () => {
    const alertas = capturarAlertas();
    const anunciar = jest.spyOn(accesibilidad, 'anunciar');
    jest.spyOn(borrarTodo, 'borrarTodosLosDatos').mockRejectedValue(new Error('disco'));
    const onBorrado = jest.fn();
    await render(<SeccionBorrarDatos onBorrado={onBorrado} />);
    await abrirMasOpciones();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar todos los datos' }));
    await pulsarBoton(alertas[0], 'Continuar');
    await pulsarBoton(alertas[1], 'Borrar todo');
    expect(onBorrado).toHaveBeenCalledWith({ ok: false, resultado: null });
    expect(alertas).toHaveLength(2);
    await waitFor(() => expect(alertas).toHaveLength(3));
    expect(alertas[2]).toEqual(expect.objectContaining({ titulo: TITULO_ERROR_BORRADO, mensaje: MENSAJE_ERROR_BORRADO }));
    expect(anunciar).not.toHaveBeenCalledWith(TEXTO_DATOS_BORRADOS);
  });

  test('en el panel: tras borrar se llaman onCerrar y onDatosBorrados', async () => {
    const alertas = capturarAlertas();
    jest.spyOn(borrarTodo, 'borrarTodosLosDatos').mockResolvedValue({ fotosBorradas: true, claveBorrada: true });
    const onCerrar = jest.fn();
    const onDatosBorrados = jest.fn();
    await render(
      <PanelConfiguracionLateral visible onCerrar={onCerrar} onDatosBorrados={onDatosBorrados} perfilUsuario={null} />
    );
    await act(async () => {});
    await abrirMasOpciones();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar todos los datos' }));
    await pulsarBoton(alertas[0], 'Continuar');
    await pulsarBoton(alertas[1], 'Borrar todo');
    await waitFor(() => expect(onCerrar).toHaveBeenCalledTimes(1));
    expect(onDatosBorrados).toHaveBeenCalledTimes(1);
  });
});

describe('CA-10: App tras borrar', () => {
  const PERFIL = {
    nombre: 'Ian',
    sexo: 'Mujer',
    fechaNacimiento: '1996-05-10',
    fechaInicioEntreno: '2024-02-01',
    alturaCm: 178,
    pesoKgBase: 80,
    pesoKgActual: 80,
    objetivo: 'Mantenimiento',
    onboardingCompletado: true,
  };

  test('vuelve a Inicio, se abre la bienvenida y ninguna vista muestra datos viejos', async () => {
    const alertas = [];
    jest.spyOn(Alert, 'alert').mockImplementation((titulo, mensaje, botones) => alertas.push({ titulo, botones }));
    await guardarPerfilCompletoUsuario(PERFIL);
    await guardarEntrenamiento({
      ejercicio: 'Press Militar Viejo',
      series: 3,
      repeticiones: 10,
      pesoKg: 40,
      fecha: obtenerFechaLocal(),
    });
    await render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Abrir configuración' })).toBeTruthy());

    // Se entra en Entrenos y se ve el registro viejo.
    await fireEvent.press(screen.getAllByRole('tab').find((t) => /Entrenos/i.test(t.props.accessibilityLabel || '')));
    await waitFor(() => expect(screen.getAllByText(/Press Militar Viejo/).length).toBeGreaterThan(0));

    // Desde Inicio, Configuración → Borrar todo.
    await fireEvent.press(screen.getAllByRole('tab').find((t) => /Inicio/i.test(t.props.accessibilityLabel || '')));
    await fireEvent.press(await screen.findByRole('button', { name: 'Abrir configuración' }));
    await act(async () => {});
    await abrirMasOpciones();
    await fireEvent.press(await screen.findByRole('button', { name: 'Borrar todos los datos' }));
    const primera = alertas.at(-1);
    await act(async () => primera.botones.find((b) => b.text === 'Continuar').onPress());
    const segunda = alertas.at(-1);
    await act(async () => {
      await segunda.botones.find((b) => b.text === 'Borrar todo').onPress();
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });

    // Sin perfil, la bienvenida queda visible; Inicio es la vista activa y nada del registro viejo se ve.
    await waitFor(() => expect(screen.getByText('Saltar por ahora')).toBeTruthy());
    expect(screen.queryAllByText(/Press Militar Viejo/)).toHaveLength(0);
    expect(await AsyncStorage.getItem('@fitness_tracker_entrenamientos_v1')).toBeNull();
  });

  // Spec 107 (RF-4, M9): con «Saltar por ahora» guardado, el borrado quita la marca y la bienvenida
  // vuelve a abrirse sin recargar.
  test('tras «Saltar por ahora», borrar todo vuelve a abrir la bienvenida', async () => {
    const alertas = [];
    jest.spyOn(Alert, 'alert').mockImplementation((titulo, mensaje, botones) => alertas.push({ titulo, botones }));
    await AsyncStorage.setItem(
      '@fitness_tracker_perfil_v1',
      JSON.stringify({ onboardingSaltado: true, onboardingCompletado: false })
    );
    await render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Abrir configuración' })).toBeTruthy());
    expect(screen.queryByText('Saltar por ahora')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir configuración' }));
    await act(async () => {});
    await abrirMasOpciones();
    await fireEvent.press(await screen.findByRole('button', { name: 'Borrar todos los datos' }));
    await act(async () => alertas.at(-1).botones.find((b) => b.text === 'Continuar').onPress());
    await act(async () => {
      await alertas.at(-1).botones.find((b) => b.text === 'Borrar todo').onPress();
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    await waitFor(() => expect(screen.getByText('Saltar por ahora')).toBeTruthy());
    expect(await AsyncStorage.getItem('@fitness_tracker_perfil_v1')).toBeNull();
  });
});
