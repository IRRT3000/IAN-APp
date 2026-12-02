/**
 * Spec 262: pulido de textos y formatos antes del lanzamiento.
 * CA-1 (sin red), CA-2 (sin nombre del modelo), CA-3 (clave en la web), CA-4 (nombre del respaldo),
 * CA-5 (un solo «Cerrar»), CA-6 (fechas de Físico), CA-7 (comas y miles) y CA-8 (alta: raya y experiencia).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import { textoProgresoGemini } from '../src/utils/progresoGemini';
import { analizarComidaConGemini, __reiniciarEstadoGeminiParaTests } from '../src/services/gemini';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import ResumenEstudioCard from '../src/components/ResumenEstudioCard';
import { nombreArchivoRespaldo } from '../src/services/respaldo';
import { obtenerFechaLocal } from '../src/services/storage';
import TarjetaAnalisisSesion from '../src/components/entrenamientos/TarjetaAnalisisSesion';
import TarjetaResumenRutina, { textoResumenRutina } from '../src/components/entrenamientos/TarjetaResumenRutina';
import { claveAnalisisSesion, __reiniciarAnalisisSesionParaTests } from '../src/services/analisisSesion';
import { textoFechaChequeo } from '../src/components/cambioFisico/renderizarTarjetaCambio';
import { formatearPesoSerie } from '../src/utils/formatoNumero';
import { construirPromptAnalisisSesion } from '../src/utils/analisisSesion';
import { resumenParaCompartir } from '../src/utils/tarjetaCompartir';
import { crearRenderPasoNacimiento } from '../src/components/onboarding/renderPasoNacimiento';
import { crearRenderEscenaCelebracion } from '../src/components/onboarding/renderEscenaCelebracion';
import { PASO_EXPERIENCIA } from '../src/components/onboarding/base';

// Gesture Handler 3 instala enlaces de Worklets en un setImmediate que fallan en Jest: se simula el gesto (como spec251).
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

const HOY = obtenerFechaLocal();
const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarEstadoGeminiParaTests();
});

describe('CA-1: sin conexión no dice «Gemini está saturado»', () => {
  test('el texto de un reintento por red dice «Sin conexión»', () => {
    const texto = textoProgresoGemini({ reintento: 1, motivo: 'SATURACION', status: 'RED' });
    expect(texto).toBe('Sin conexión, reintentando (1/2)…');
    expect(texto).not.toMatch(/saturado/);
    expect(textoProgresoGemini({ reintento: 2, motivo: 'SATURACION', status: 503 })).toBe(
      'Gemini está saturado, reintentando (2/2)...'
    );
  });

  test('el evento de reintento del motor de failover trae el status del fallo', async () => {
    const espiaClave = jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('CLAVE_DE_PRUEBA_1234567890abcdef');
    const fetchOriginal = global.fetch;
    const comida = { nombre: 'Manzana', calorias: 95, proteinas: 0.5, carbohidratos: 25, grasas: 0.3 };
    global.fetch = jest
      .fn()
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(comida) }] } }] }),
      });
    const eventos = [];
    const entorno = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
    try {
      await analizarComidaConGemini('QUJD', 'Snack', { entorno, onProgreso: (e) => eventos.push(e) });
    } finally {
      global.fetch = fetchOriginal;
      espiaClave.mockRestore();
    }
    const reintento = eventos.find((e) => e.reintento);
    expect(reintento).toMatchObject({ reintento: 1, motivo: 'SATURACION', status: 'RED' });
    expect(textoProgresoGemini(reintento)).toMatch(/^Sin conexión/);
  });
});

describe('CA-2: ninguna pantalla muestra el nombre del modelo', () => {
  test('el resumen de Estudio no pinta «gemini-3.5-flash-lite»', async () => {
    const entrada = { hora12h: '21:05', modeloUsado: 'gemini-3.5-flash-lite', resultado: { veredicto: 7, resumenSimple: 'Bien.' } };
    await render(<ResumenEstudioCard esHoy hayDatos entradaResumen={entrada} onAnalizar={jest.fn()} />);
    expect(screen.getByText(/Generado a las 21:05/)).toBeTruthy();
    expect(screen.queryByText(/gemini-3\.5-flash-lite/)).toBeNull();
  });
});

describe('CA-3: el texto de la clave en la web dice «en este navegador»', () => {
  // `ES_WEB` se fija al importar el panel: este archivo lo carga por primera vez ya en la web.
  // El texto del teléfono se comprueba en spec262Telefono.test.js.
  test('en la web, al guardar la clave dice «en este navegador»', () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    try {
      const { TEXTO_CLAVE_GUARDADA } = require('../src/components/PanelConfiguracionLateral');
      expect(TEXTO_CLAVE_GUARDADA).toBe('Clave validada y guardada en este navegador.');
    } finally {
      Platform.OS = original;
    }
  });
});

describe('CA-4: el respaldo se llama respaldo-ixn-AAAA-MM-DD.json', () => {
  test('nombre con el prefijo nuevo y la fecha local', () => {
    expect(nombreArchivoRespaldo()).toBe(`respaldo-ixn-${HOY}.json`);
  });
});

describe('CA-5: el análisis de sesión tiene un solo «Cerrar»', () => {
  const ENTRENOS = [
    { id: 'e1', ejercicio: 'Sentadilla', fecha: HOY, creadoEn: 1, grupoMuscular: 'Piernas', implemento: 'Barra', series: 1, repeticiones: 8, pesoMaximo: 80, seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 8 }] },
  ];
  const sembrarAnalisis = () =>
    AsyncStorage.setItem(
      claveAnalisisSesion(HOY),
      JSON.stringify({ fecha: HOY, creadoEn: 1, analisis: { resumen: 'Buena sesión.', puntos: ['Bien.'], sugerencia: null } })
    );

  beforeEach(() => __reiniciarAnalisisSesionParaTests());

  test('dentro de «Rutina terminada» solo queda el «Cerrar» de la tarjeta', async () => {
    await sembrarAnalisis();
    const resumen = { nombre: 'Pierna', minutos: 40, ejercicios: 1, series: 1, volumen: 640, records: [] };
    await render(
      <TarjetaResumenRutina resumen={resumen} onCerrar={jest.fn()} fecha={HOY} registrosDelDia={ENTRENOS} entrenamientos={ENTRENOS} />
    );
    await vaciar();
    expect(screen.getByText('Buena sesión.')).toBeTruthy();
    expect(screen.getAllByText('Cerrar')).toHaveLength(1);
    expect(screen.getByText('Volver a analizar')).toBeTruthy();
  });

  test('suelto (pie de la lista) conserva su único «Cerrar»', async () => {
    await sembrarAnalisis();
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={ENTRENOS} entrenamientos={ENTRENOS} />);
    await vaciar();
    expect(screen.getAllByText('Cerrar')).toHaveLength(1);
  });
});

describe('CA-6: la lista de Físico no muestra «AAAA-MM-DD»', () => {
  test('la fecha de un chequeo sale legible', () => {
    const texto = textoFechaChequeo({ fecha: '2026-12-07', hora12h: '07:36' }, '2026-12-02');
    expect(texto).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(texto).toBe('lunes 7 de diciembre · 07:36');
  });
});

describe('CA-7: comas y miles con el mismo formateador', () => {
  test('rutina terminada y análisis de sesión escriben los kg como formatearPesoSerie', () => {
    for (const volumen of [15255.5, 5977.5]) {
      const esperado = formatearPesoSerie(volumen);
      const rutina = textoResumenRutina({ nombre: 'Pierna', ejercicios: 1, series: 3, volumen, records: [] });
      expect(rutina).toContain(`kilos movidos ${esperado} kg`);
      const prompt = construirPromptAnalisisSesion({ fecha: '2026-12-02', ejercicios: [], totalSeries: 3, volumen });
      expect(prompt).toContain(`volumen ${esperado} kg`);
    }
  });

  test('la tarjeta de compartir escribe 28,5 con coma', () => {
    const registros = [
      { id: 'r1', ejercicio: 'Curl', fecha: HOY, implemento: 'Mancuerna', series: 1, repeticiones: 10, seriesDetalle: [{ serie: 1, peso: 28.5, repeticiones: 10 }] },
    ];
    const { filas } = resumenParaCompartir({ registros });
    expect(filas[0].detalle).toBe('28,5 kg × 10');
  });
});

describe('CA-8: alta sin raya suelta ni experiencia inventada', () => {
  const sinAnimar = {};
  const ref = { current: {} };

  test('el paso de fecha de nacimiento no tiene ningún «—» suelto', async () => {
    const ctx = {
      ajustarAnioNacimiento: jest.fn(),
      ajustarDiaNacimiento: jest.fn(),
      ajustarMesNacimiento: jest.fn(),
      anioNac: null,
      bloque1AnimStyle: sinAnimar,
      bloque2AnimStyle: sinAnimar,
      cambiarCampo: jest.fn(),
      diaNac: null,
      edadBadgeAnimStyle: sinAnimar,
      edadCalculada: null,
      erroresCampos: {},
      fechaNacimientoLegible: '',
      mesNac: null,
      refsCampos: ref,
      registrarCampo: jest.fn(),
    };
    await render(crearRenderPasoNacimiento(ctx)());
    expect(screen.queryByText('—')).toBeNull();
  });

  const ctxCelebracion = (extra) => ({
    celebCheckAnimStyle: sinAnimar,
    celebCtaAnimStyle: sinAnimar,
    celebHeaderAnimStyle: sinAnimar,
    celebRingAnimStyle: sinAnimar,
    estaturaCm: 175,
    fechaInicioEntrenoEfectiva: null,
    fechaNacimientoYYYYMMDD: '1996-01-01',
    handleFinalizarCelebracion: jest.fn(),
    insets: { headerPaddingTop: 0 },
    modoEdicion: false,
    nombre: 'Ian',
    objetivo: 'Mantenimiento',
    pItem1Style: sinAnimar,
    pItem2Style: sinAnimar,
    pItem3Style: sinAnimar,
    pItem4Style: sinAnimar,
    pItem5Style: sinAnimar,
    pItem6Style: sinAnimar,
    pasaporteCardBorderStyle: sinAnimar,
    perfilConsolidado: null,
    pesoInicialKg: 80,
    sexo: 'Hombre',
    ...extra,
  });

  test('la ficha de perfil sin experiencia preguntada no muestra la fila de experiencia', async () => {
    const vista = await render(crearRenderEscenaCelebracion(ctxCelebracion({ flujo: [1, 2, 3, 4, 6] }))());
    expect(screen.getByText('Peso al empezar')).toBeTruthy();
    expect(screen.queryByText('Experiencia')).toBeNull();
    expect(screen.queryByText('Recién iniciado')).toBeNull();
    await vista.unmount();

    await render(
      crearRenderEscenaCelebracion(ctxCelebracion({ flujo: [PASO_EXPERIENCIA], fechaInicioEntrenoEfectiva: '2025-01-01' }))()
    );
    expect(screen.getByText('Experiencia')).toBeTruthy();
  });
});
