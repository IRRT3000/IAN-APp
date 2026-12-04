/**
 * Spec 115: el botón de IA en cada apartado. CA-1 (sin clave, en las 5 pantallas), CA-2 (cambio en vivo),
 * CA-3 (Analizar mi sesión), CA-4 (doble toque) y CA-6 (nota de privacidad).
 * Claves falsas y Gemini simulado: `global.fetch` es un mock que no debe llamarse.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertas from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { BotonIA } from '../src/components/base';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import ResumenEstudioCard from '../src/components/ResumenEstudioCard';
import { obtenerFechaLocal, STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { claveAnalisisSesion, __reiniciarAnalisisSesionParaTests } from '../src/services/analisisSesion';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { TITULO_SIN_CLAVE_IA, MENSAJE_SIN_CLAVE_IA } from '../src/utils/textosIA';
import { abrirHojaAnotar, esperarTrasHoja } from '../test-utils/anotarComida';

const SecureStore = require('expo-secure-store');

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = obtenerFechaLocal();
const CLAVE = 'clave-de-prueba-1234567890';
const SUFIJO = '. No disponible: activa la IA gratis en Configuración.';
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-01',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const ENTRENOS = [
  { id: 'e1', ejercicio: 'Sentadilla', fecha: HOY, creadoEn: 1, grupoMuscular: 'Piernas', implemento: 'Barra', series: 2, repeticiones: 8, pesoMaximo: 80, seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 8 }, { serie: 2, peso: 80, repeticiones: 7 }] },
];
const FISICO = [
  { id: 'r-2', fecha: HOY, hora12h: '8:15', momentoDia: 'En ayunas', pesoKg: 79.2, urisFotos: [], cantidadFotos: 1, resumenSimple: 'Hoy.', veredicto: 8, puntosClave: [], comparacionAnterior: null },
  { id: 'r-1', fecha: HOY, hora12h: '7:00', momentoDia: 'En ayunas', pesoKg: 80.1, urisFotos: [], cantidadFotos: 1, resumenSimple: 'Antes.', veredicto: 7, puntosClave: [], comparacionAnterior: null },
];
// Spec 290 (CA-7): «Comparar» está en el detalle del chequeo, que se abre tocando su fila.
const abrirChequeoReciente = () => fireEvent.press(screen.getByRole('button', { name: /, 79,2 kg, / }));
const ANALISIS = {
  resumen: 'Buena sesión de pierna.',
  puntos: ['Mantienes 80 kg.', 'La segunda serie bajó una rep.'],
  sugerencia: { ejercicio: 'Sentadilla', texto: 'Busca 8 reps en las dos series.' },
};

let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  __reiniciarAnalisisSesionParaTests();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
  global.fetch = jest.fn();
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
  // Spec 158: con el check-in de hoy registrado, la tarjeta del día de Inicio es el consejo (o su versión sin clave).
  await AsyncStorage.setItem('@fitness_tracker_checkin_v1', JSON.stringify({ [HOY]: { animo: 4, suenoHoras: 7 } }));
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};
const conClave = () => jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
const botonesAlerta = () => espiaAlerta.mock.calls[espiaAlerta.mock.calls.length - 1][2];

const PANTALLAS = [
  ['Inicio', 'Consejo del día con IA', (onConf) => (
    <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} datosCargados onAbrirConfiguracionIA={onConf} onIrANutricion={jest.fn()} onIrAEstudio={jest.fn()} onIrAFitnessTracker={jest.fn()} />
  )],
  ['Entrenos', 'Analizar mi sesión con IA', (onConf) => <EntrenamientosView entrenamientos={ENTRENOS} onAbrirConfiguracion={onConf} />],
  ['Nutrición', 'Foto de la comida: escanear con la cámara', (onConf) => <NutricionView perfilUsuario={PERFIL} comidasExternas={[]} onAbrirConfiguracion={onConf} />],
  ['Físico', 'Comparar con registro anterior', (onConf) => (
    <CambioFisicoView cambiosExternos={FISICO} perfilExterno={PERFIL} perfilUsuario={PERFIL} onAbrirConfiguracion={onConf} />
  )],
  // Spec 291 (CA-5): el resumen de Estudio es una fila «Resumen de hoy» y su nombre empieza por ese texto.
  ['Estudio', 'Resumen de hoy: analizar mi día de estudio con inteligencia artificial', (onConf) => (
    <ResumenEstudioCard esHoy hayDatos sesionesHoy={[{ id: 's1', fecha: HOY, materiaId: 'm1', minutos: 30, tema: 'Derivadas', apuntes: 'Regla de la cadena', creadaEn: 1 }]} onAnalizar={jest.fn()} onAbrirConfiguracion={onConf} />
  )],
];

describe('CA-1: sin clave, el botón se ve como IA (Spec 167) en los 5 apartados y no llama a Gemini', () => {
  test.each(PANTALLAS)('%s', async (apartado, nombre, crear) => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    try {
      const onConf = jest.fn();
      await render(crear(onConf));
      await vaciar();
      if (apartado === 'Físico') await abrirChequeoReciente();
      // Spec 293 (CA-7): la foto de Nutrición vive en la hoja «Anotar comida».
      if (apartado === 'Nutrición') await abrirHojaAnotar();
      const boton = await waitFor(() => screen.getByRole('button', { name: `${nombre}${SUFIJO}` }));
      expect(boton.props.accessibilityState?.disabled).toBe(true);
      // Spec 167 (CA-1): sin nota visible; el botón lleva el destello y la marca «IA».
      expect(screen.queryByText('Actívala gratis en Configuración')).toBeNull();
      expect(within(boton).getAllByTestId('destello-ia', { includeHiddenElements: true }).length).toBe(1);
      // Spec 291 (CA-4), Spec 292 (CA-5) y Spec 293 (CA-7): las filas de Estudio, Entrenos y la hoja de Nutrición no
      // llevan la marca «IA»; su detalle dice «Conecta la IA en Configuración».
      if (apartado === 'Estudio' || apartado === 'Entrenos' || apartado === 'Nutrición') expect(within(boton).getByText('Conecta la IA en Configuración')).toBeTruthy();
      else expect(within(boton).getByTestId('marca-ia', { includeHiddenElements: true })).toBeTruthy();
      await fireEvent.press(boton);
      if (apartado === 'Nutrición') await esperarTrasHoja();
      await vaciar();
      expect(espiaAlerta).toHaveBeenCalledTimes(1);
      expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO_SIN_CLAVE_IA);
      const ir = botonesAlerta().find((b) => b.text === 'Ir a Configuración');
      expect(ir).toBeTruthy();
      await act(async () => ir.onPress());
      await act(async () => {
        await jest.runOnlyPendingTimersAsync();
      });
      expect(onConf).toHaveBeenCalledTimes(1);
      expect(global.fetch).not.toHaveBeenCalled();
      if (apartado !== 'Nutrición') expect(espiaAlerta.mock.calls[0][1]).toBe(MENSAJE_SIN_CLAVE_IA);
    } finally {
      jest.useRealTimers();
    }
  });

  test('Físico: el botón del modal de báscula también está apagado', async () => {
    const ImagePicker = require('expo-image-picker');
    ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///cache/nueva.jpg', base64: 'QUJD', width: 100, height: 100 }],
    });
    await render(<CambioFisicoView cambiosExternos={[]} perfilExterno={PERFIL} perfilUsuario={PERFIL} onAbrirConfiguracion={jest.fn()} />);
    await vaciar();
    // Spec 290 (CA-6): «Nuevas» pregunta Cámara o Galería en el teléfono.
    await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    await act(async () => espiaAlerta.mock.calls[0][2].find((b) => b.text === 'Galería').onPress());
    espiaAlerta.mockClear();
    await vaciar();
    await fireEvent.press(screen.getByText(/Continuar a báscula y hora/));
    await vaciar();
    const boton = screen.getByRole('button', { name: `Analizar con Gemini${SUFIJO}` });
    await fireEvent.press(boton);
    expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO_SIN_CLAVE_IA);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('Estudio: manejarAnalizar sin clave no llama a Gemini aunque se salte el botón', async () => {
    const { renderHook } = require('@testing-library/react-native');
    const { useEstudio } = require('../src/utils/useEstudio');
    const espia = jest.spyOn(gemini, 'analizarEstudioDelDiaConGemini');
    const sesiones = [{ id: 's1', fecha: HOY, materiaId: 'm1', minutos: 30, tema: 'Derivadas', apuntes: 'Regla', creadaEn: 1 }];
    const { result } = await renderHook(() => useEstudio({ sesionesExternas: sesiones, materiasExternas: [] }));
    await act(async () => {
      await result.current.manejarAnalizar();
    });
    expect(espia).not.toHaveBeenCalled();
    expect(espiaAlerta.mock.calls[0][0]).toBe(TITULO_SIN_CLAVE_IA);
  });
});

describe('CA-2: guardar o borrar la clave cambia los botones sin recargar', () => {
  test('BotonIA pasa a activo y vuelve a apagado', async () => {
    const onPress = jest.fn();
    await render(<BotonIA texto="Analizar" onPress={onPress} />);
    await vaciar();
    expect(screen.getByRole('button', { name: `Analizar${SUFIJO}` })).toBeTruthy();
    await act(async () => {
      await apiKeyStorage.guardarApiKeyGemini(CLAVE);
    });
    await vaciar();
    const activo = screen.getByRole('button', { name: 'Analizar' });
    expect(activo.props.accessibilityState?.disabled).toBe(false);
    await fireEvent.press(activo);
    expect(onPress).toHaveBeenCalledTimes(1);
    await act(async () => {
      await apiKeyStorage.eliminarApiKeyGemini();
    });
    await vaciar();
    expect(screen.getByRole('button', { name: `Analizar${SUFIJO}` })).toBeTruthy();
  });

  test('Inicio: la tarjeta sin clave desaparece al guardar la clave', async () => {
    await render(<MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} datosCargados />);
    await vaciar();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    await act(async () => {
      await apiKeyStorage.guardarApiKeyGemini(CLAVE);
    });
    await vaciar();
    expect(screen.queryByTestId('boton-consejo-ia')).toBeNull();
  });

  test('mientras no se sabe si hay clave, un hueco sin texto', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockImplementation(() => new Promise(() => {}));
    await render(<BotonIA texto="Analizar" onPress={jest.fn()} />);
    expect(screen.getByTestId('boton-ia-reserva', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Analizar')).toBeNull();
  });
});

describe('CA-3 y CA-4: Analizar mi sesión', () => {
  test('muestra resumen, puntos y sugerencia; al reabrir sale lo guardado sin otra llamada', async () => {
    conClave();
    const espia = jest.spyOn(gemini, 'analizarSesionEntrenoConGemini').mockResolvedValue({ analisis: ANALISIS, modeloUsado: 'm' });
    const vista = await render(<EntrenamientosView entrenamientos={ENTRENOS} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Analizar mi sesión con IA' }));
    await vaciar();
    expect(screen.getByText(ANALISIS.resumen)).toBeTruthy();
    expect(screen.getByText(ANALISIS.puntos[1])).toBeTruthy();
    expect(screen.getByText('Próxima vez · Sentadilla')).toBeTruthy();
    expect(screen.getByText(ANALISIS.sugerencia.texto)).toBeTruthy();
    await vista.unmount();

    await render(<EntrenamientosView entrenamientos={ENTRENOS} />);
    await vaciar();
    expect(screen.getByText(ANALISIS.resumen)).toBeTruthy();
    expect(espia).toHaveBeenCalledTimes(1);
    // «Cerrar» la oculta y «Ver análisis» la vuelve a mostrar sin llamar.
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar el análisis de la sesión' }));
    expect(screen.queryByText(ANALISIS.resumen)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver análisis de la sesión' }));
    expect(screen.getByText(ANALISIS.resumen)).toBeTruthy();
    expect(espia).toHaveBeenCalledTimes(1);
  });

  test('una respuesta fuera del esquema muestra el error y no guarda nada', async () => {
    conClave();
    jest
      .spyOn(gemini, 'analizarSesionEntrenoConGemini')
      .mockRejectedValue(new gemini.GeminiError('Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.', { status: 'JSON' }));
    await render(<EntrenamientosView entrenamientos={ENTRENOS} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Analizar mi sesión con IA' }));
    await vaciar();
    expect(espiaAlerta).toHaveBeenCalledWith(
      'No se pudo analizar la sesión',
      'Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.',
      expect.any(Array)
    );
    expect(await AsyncStorage.getItem(claveAnalisisSesion(HOY))).toBeNull();
    expect(screen.getByRole('button', { name: 'Analizar mi sesión con IA' })).toBeTruthy();
  });

  test('doble toque: una sola llamada y «Analizando…» mientras tanto (CA-4)', async () => {
    conClave();
    let resolver;
    const espia = jest
      .spyOn(gemini, 'analizarSesionEntrenoConGemini')
      .mockImplementation(() => new Promise((r) => (resolver = r)));
    await render(<EntrenamientosView entrenamientos={ENTRENOS} />);
    await vaciar();
    const boton = screen.getByRole('button', { name: 'Analizar mi sesión con IA' });
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    await vaciar();
    expect(screen.getByText('Analizando…')).toBeTruthy();
    const ocupado = screen.getByRole('button', { name: 'Analizando…' });
    await fireEvent.press(ocupado);
    expect(espia).toHaveBeenCalledTimes(1);
    await act(async () => resolver({ analisis: ANALISIS, modeloUsado: 'm' }));
    await vaciar();
    expect(screen.getByText(ANALISIS.resumen)).toBeTruthy();
  });

  test('Estudio: doble toque con clave, una sola llamada (CA-4)', async () => {
    conClave();
    let resolver;
    const onAnalizar = jest.fn(() => new Promise((r) => (resolver = r)));
    const sesiones = [{ id: 's1', fecha: HOY, materiaId: 'm1', minutos: 30, tema: 'Derivadas', apuntes: 'Regla', creadaEn: 1 }];
    await render(<ResumenEstudioCard esHoy hayDatos sesionesHoy={sesiones} onAnalizar={onAnalizar} />);
    await vaciar();
    const boton = screen.getByRole('button', { name: 'Resumen de hoy: analizar mi día de estudio con inteligencia artificial' });
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    await vaciar();
    expect(onAnalizar).toHaveBeenCalledTimes(1);
    await act(async () => resolver());
  });

  test('Físico: doble toque en «Comparar» con clave, una sola llamada (CA-4)', async () => {
    conClave();
    const espia = jest.spyOn(gemini, 'compararCambioFisicoConGemini').mockImplementation(() => new Promise(() => {}));
    await render(<CambioFisicoView cambiosExternos={FISICO} perfilExterno={PERFIL} perfilUsuario={PERFIL} />);
    await vaciar();
    await abrirChequeoReciente();
    const boton = screen.getByRole('button', { name: 'Comparar con el registro anterior' });
    // Dos toques en el mismo instante (mismo render). Se llama al manejador del nodo y no a `fireEvent.press`, que
    // esperaría la promesa de la comparación (aquí no termina nunca).
    const evento = { nativeEvent: {}, persist: () => {} };
    await act(async () => {
      boton.props.onClick(evento);
      boton.props.onClick(evento);
    });
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia).toHaveBeenCalledTimes(1);
  });

  test('Físico: mientras se lee la clave, ni «Comparar» activo ni apagado (solo el hueco)', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockImplementation(() => new Promise(() => {}));
    await render(<CambioFisicoView cambiosExternos={FISICO} perfilExterno={PERFIL} perfilUsuario={PERFIL} />);
    await act(async () => {});
    await abrirChequeoReciente();
    expect(screen.queryByRole('button', { name: /^Comparar/ })).toBeNull();
  });

  test('un día sin fuerza no muestra el botón', async () => {
    conClave();
    await render(<EntrenamientosView entrenamientos={[]} />);
    await vaciar();
    expect(screen.queryByRole('button', { name: /^Analizar mi sesión/ })).toBeNull();
  });
});

describe('CA-6: nota de privacidad con clave', () => {
  test('sale la primera vez bajo el botón y no vuelve', async () => {
    conClave();
    const nota = 'Se envía a Google Gemini solo lo necesario para este análisis.';
    const vista = await render(<BotonIA texto="Analizar" apartado="estudio" onPress={jest.fn()} />);
    await vaciar();
    expect(screen.getByText(nota)).toBeTruthy();
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).iaAvisoVisto).toEqual({ estudio: true });
    await vista.unmount();
    require('../src/services/avisoPrivacidadIA').__reiniciarAvisoPrivacidadParaTests();
    await render(<BotonIA texto="Analizar" apartado="estudio" onPress={jest.fn()} />);
    await vaciar();
    expect(screen.queryByText(nota)).toBeNull();
  });

  test('sin clave no sale la nota ni se marca', async () => {
    await render(<BotonIA texto="Analizar" apartado="estudio" onPress={jest.fn()} />);
    await vaciar();
    expect(screen.queryByText(/Se envía a Google Gemini/)).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).toBeNull();
  });
});
