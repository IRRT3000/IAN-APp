/**
 * Spec 093: «Registrar» sin tapar nada y «Saltar por ahora» sin perfil inventado (CA-1 a CA-6).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import App from '../App';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import CambioFisicoView from '../src/components/CambioFisicoView';
import NutricionView from '../src/components/NutricionView';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import { ALTO_BARRA_REGISTRAR } from '../src/components/inicio/BotonRegistrar';
import * as gemini from '../src/services/gemini';
import * as alertUtils from '../src/utils/alertUtils';
import {
  PERFIL_USUARIO_BASE,
  STORAGE_KEY_PERFIL,
  STORAGE_KEY_SESION_ACTIVA_DRAFT,
  cargarPerfilUsuario,
  guardarMetaNutricion,
  guardarPerfilCompletoUsuario,
  marcarOnboardingSaltado,
  obtenerFechaLocal,
} from '../src/services/storage';
import * as ImagePicker from 'expo-image-picker';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas } from '../src/utils/barraPestanas';
import { debeAbrirBienvenida } from '../src/utils/useMetaNutricionActiva';
import { TOKENS } from '../src/theme/tokens';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { toqueBloqueadoPorCierreModal } from '../src/utils/ultimoCierreModal';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve('CLAVE_DE_PRUEBA_1234567890abcdef')),
}));
// Gesture Handler 3 instala enlaces de Worklets en un setImmediate que fallan en Jest: se simula el gesto.
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

// setupComponentes simula insets con bottom = 34.
const INSET_INFERIOR = 34;
const HOY = obtenerFechaLocal();

const PERFIL_COMPLETO = {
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

/** Ningún texto ni etiqueta accesible lleva los datos del perfil por defecto. */
const sinDatosInventados = () => {
  expect(screen.queryAllByText(/182/)).toHaveLength(0);
  expect(screen.queryAllByText(/\b74\b/)).toHaveLength(0);
  expect(screen.queryAllByText(/Hombre/)).toHaveLength(0);
  expect(screen.queryAllByText(/16 años/)).toHaveLength(0);
  expect(screen.queryAllByLabelText(/182|Hombre|16 años|\b74\b/)).toHaveLength(0);
};

beforeEach(async () => {
  await AsyncStorage.clear();
  gemini.__reiniciarEstadoGeminiParaTests();
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('CA-1: barra fija «Registrar» en Inicio', () => {
  test('Spec 320: Registrar → Entreno muestra el borrador de ayer sin abrirlo y se conserva al cambiar de pestaña', async () => {
    await marcarOnboardingSaltado();
    const crudo = JSON.stringify({
      ejercicio: 'Press de banca',
      fecha: sumarDias(HOY, -1),
      seriesDetalle: [{ serie: 1, peso: '50', repeticiones: '8' }],
    });
    await AsyncStorage.setItem(STORAGE_KEY_SESION_ACTIVA_DRAFT, crudo);
    await render(<App />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Registrar algo' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Entreno: empieza o sigue/ }));
    const seguir = { name: 'Seguir con Press de banca' };
    expect(await screen.findByRole('button', seguir)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Empezar ejercicio' })).toBeTruthy();
    expect(screen.queryByText(/^Viendo el |^Registrando el /)).toBeNull();
    expect(screen.queryByLabelText('Repeticiones, serie 1')).toBeNull();
    await waitFor(() => expect(toqueBloqueadoPorCierreModal()).toBe(false));
    await fireEvent.press(screen.getByRole('tab', { name: /^Físico/ }));
    expect(screen.queryByRole('button', seguir)).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: /^Entrenos/ }));
    expect(await screen.findByRole('button', seguir)).toBeTruthy();
    expect(await AsyncStorage.getItem(STORAGE_KEY_SESION_ACTIVA_DRAFT)).toBe(crudo);
  });

  test('sin botón redondo; barra opaca con «Registrar algo» y hueco suficiente en el scroll', async () => {
    await render(
      <MenuBienvenida
        fechaHoy={HOY}
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={PERFIL_COMPLETO}
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
        onRegistrar={jest.fn()}
      />
    );
    await act(async () => {});
    expect(screen.queryByTestId('boton-registrar')).toBeNull();
    const barra = screen.getByTestId('barra-registrar');
    const estiloBarra = StyleSheet.flatten(barra.props.style);
    expect(estiloBarra.backgroundColor).toBe(TOKENS.colors.canvas);
    expect(estiloBarra.left).toBe(0);
    expect(estiloBarra.right).toBe(0);
    expect(estiloBarra.borderRadius).toBeUndefined();
    expect(within(barra).getByRole('button', { name: 'Registrar algo' })).toBeTruthy();

    const scroll = screen.getByTestId('scroll-inicio');
    const relleno = StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom;
    expect(relleno).toBeGreaterThanOrEqual(ALTO_BARRA_REGISTRAR + altoBarraPestanas(INSET_INFERIOR));
  });

  test('sin perfil, «Completar perfil» de la Siguiente acción abre el alta (no la edición)', async () => {
    const onCompletarPerfil = jest.fn();
    const onAbrirEdicionPerfil = jest.fn();
    await render(
      <MenuBienvenida
        fechaHoy={HOY}
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={{ ...PERFIL_USUARIO_BASE }}
        datosCargados
        onIrAFitnessTracker={jest.fn()}
        onIrANutricion={jest.fn()}
        onRegistrar={jest.fn()}
        onAbrirEdicionPerfil={onAbrirEdicionPerfil}
        onCompletarPerfil={onCompletarPerfil}
      />
    );
    await act(async () => {});
    await fireEvent.press(await screen.findByRole('button', { name: 'Completar perfil' }));
    expect(onCompletarPerfil).toHaveBeenCalledTimes(1);
    expect(onAbrirEdicionPerfil).not.toHaveBeenCalled();
  });
});

describe('CA-2: barra de «Nueva sesión» en Estudio', () => {
  test('opaca y el listado deja hueco para la barra completa', async () => {
    await render(
      <EstudioConCrono
        sesionesExternas={[]}
        materiasExternas={[{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }]}
        datosCargados
        onSesionesActualizadas={jest.fn()}
        onMateriasActualizadas={jest.fn()}
      />
    );
    await act(async () => {});
    const barra = screen.getByTestId('barra-nueva-sesion');
    expect(StyleSheet.flatten(barra.props.style).backgroundColor).toBe(TOKENS.colors.canvas);
    const lista = screen.getByTestId('lista-estudio');
    const relleno = StyleSheet.flatten(lista.props.contentContainerStyle).paddingBottom;
    expect(relleno).toBeGreaterThanOrEqual(
      altoBarraPestanas(INSET_INFERIOR) + ALTO_BARRA_ACCION_FIJA + TOKENS.spacing.md
    );
  });
});

describe('CA-3: «Saltar por ahora» se recuerda', () => {
  test('onboardingSaltado se guarda y se lee; un valor no booleano queda en false', async () => {
    expect((await cargarPerfilUsuario()).onboardingSaltado).toBe(false);
    const perfil = await marcarOnboardingSaltado();
    expect(perfil.onboardingSaltado).toBe(true);
    expect(perfil.onboardingCompletado).toBe(false);
    // Solo se guardan las marcas: nunca los valores por defecto del perfil.
    const crudo = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PERFIL));
    expect(crudo.alturaCm).toBeUndefined();
    expect(crudo.sexo).toBeUndefined();
    expect(crudo.onboardingSaltado).toBe(true);

    for (const valor of ['true', 1, null, {}]) {
      await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify({ onboardingSaltado: valor }));
      expect((await cargarPerfilUsuario()).onboardingSaltado).toBe(false);
    }
  });

  test('un perfil ya completo no se marca como saltado', async () => {
    await guardarPerfilCompletoUsuario(PERFIL_COMPLETO);
    const perfil = await marcarOnboardingSaltado();
    expect(perfil.onboardingCompletado).toBe(true);
    expect(perfil.onboardingSaltado).toBe(false);
  });

  test('la función que decide: sin perfil sí; saltado o completo, no', () => {
    expect(debeAbrirBienvenida({ ...PERFIL_USUARIO_BASE })).toBe(true);
    expect(debeAbrirBienvenida(null)).toBe(true);
    expect(debeAbrirBienvenida({ ...PERFIL_USUARIO_BASE, onboardingSaltado: true })).toBe(false);
    expect(debeAbrirBienvenida({ ...PERFIL_USUARIO_BASE, onboardingCompletado: true })).toBe(false);
  });

  test('App: sin perfil abre la bienvenida; tras saltar, el siguiente arranque no', async () => {
    const primera = await render(<App />);
    await act(async () => {});
    const saltar = await screen.findAllByRole('button', { name: 'Saltar por ahora' });
    await act(async () => {
      await fireEvent.press(saltar[0]);
    });
    await waitFor(() => expect(screen.queryAllByRole('button', { name: 'Saltar por ahora' })).toHaveLength(0));
    expect((await cargarPerfilUsuario()).onboardingSaltado).toBe(true);
    await primera.unmount();

    await render(<App />);
    await act(async () => {});
    await act(async () => {});
    expect(screen.queryAllByRole('button', { name: 'Saltar por ahora' })).toHaveLength(0);
  });

  test('App: «Completar perfil» en Físico abre el alta completa (no la edición)', async () => {
    await marcarOnboardingSaltado();
    await render(<App />);
    await act(async () => {});
    await act(async () => {});
    await fireEvent.press(screen.getByRole('tab', { name: /^Físico/ }));
    await act(async () => {});
    sinDatosInventados();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Completar perfil' })[0]);
    await act(async () => {});
    // «Saltar por ahora» solo existe en el alta completa.
    expect((await screen.findAllByRole('button', { name: 'Saltar por ahora' })).length).toBeGreaterThan(0);
  });
});

describe('CA-4: Físico y Configuración sin perfil completo', () => {
  const propsFisico = (cambios = []) => ({
    cambiosExternos: cambios,
    entrenamientosHoy: [],
    comidasHoy: [],
    perfilExterno: { ...PERFIL_USUARIO_BASE },
    perfilUsuario: { ...PERFIL_USUARIO_BASE },
  });

  // Spec 290 (CA-8): sin perfil real, «Perfil» cambia Estatura y Edad por una sola fila «Completar perfil».
  test('Físico: sin Estatura ni Edad y con «Completar perfil»', async () => {
    const onCompletarPerfil = jest.fn();
    const onAbrirEdicionPerfil = jest.fn();
    await render(
      <CambioFisicoView {...propsFisico()} onCompletarPerfil={onCompletarPerfil} onAbrirEdicionPerfil={onAbrirEdicionPerfil} />
    );
    await act(async () => {});
    sinDatosInventados();
    expect(screen.queryByText('Estatura')).toBeNull();
    expect(screen.queryByText('Edad y experiencia')).toBeNull();
    // La fila abre el alta completa; «Editar perfil» no aparece.
    expect(screen.queryByRole('button', { name: 'Editar perfil' })).toBeNull();
    const botones = screen.getAllByRole('button', { name: 'Completar perfil' });
    expect(botones).toHaveLength(1);
    await fireEvent.press(botones[0]);
    expect(onCompletarPerfil).toHaveBeenCalledTimes(1);
    expect(onAbrirEdicionPerfil).not.toHaveBeenCalled();
  });

  test('Físico: sin peso real, la báscula exige un ajuste antes de analizar', async () => {
    jest.spyOn(ImagePicker, 'launchImageLibraryAsync').mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://foto.jpg', base64: 'QUJD' }],
    });
    const analizar = jest.spyOn(gemini, 'analizarCambioFisicoConGemini');
    await render(<CambioFisicoView {...propsFisico()} onCompletarPerfil={jest.fn()} />);
    await act(async () => {});
    // Spec 290 (CA-6): «Nuevas» pregunta Cámara o Galería en el teléfono.
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    await act(async () => {
      await alerta.mock.calls[0][2].find((b) => b.text === 'Galería').onPress();
    });
    alerta.mockRestore();
    await fireEvent.press(await screen.findByRole('button', { name: 'Continuar a báscula y hora' }));
    const boton = await screen.findByRole('button', { name: 'Analizar con IA' });
    expect(boton).toBeDisabled();
    expect(screen.getByText('Ajusta tu peso con los botones antes de analizar.')).toBeTruthy();
    await fireEvent.press(boton);
    expect(analizar).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Ajustar peso +1 kilogramos' }));
    expect(screen.getByRole('button', { name: 'Analizar con IA' })).not.toBeDisabled();
    expect(screen.queryByText('Ajusta tu peso con los botones antes de analizar.')).toBeNull();
  });

  // Spec 290 (CA-1): la celda «Peso» pasó a la cifra principal.
  test('Físico: con un registro de 80 kg, la cifra muestra 80', async () => {
    const registro = { id: 'r1', fecha: HOY, hora12h: '08:00 AM', momentoDia: 'En ayunas', pesoKg: 80, soloPeso: true, urisFotos: [] };
    await render(<CambioFisicoView {...propsFisico([registro])} onCompletarPerfil={jest.fn()} />);
    await act(async () => {});
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('80 kg, Anota otro día para ver tu tendencia');
    expect(screen.queryByText('Estatura')).toBeNull();
  });

  test('Configuración: el pasaporte muestra «—» y «Completar perfil»', async () => {
    const onCompletarPerfil = jest.fn();
    await render(
      <PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={{ ...PERFIL_USUARIO_BASE }} onCompletarPerfil={onCompletarPerfil} onRecalcularMetas={jest.fn()} />
    );
    await act(async () => {});
    expect(screen.queryByText(/182 cm/)).toBeNull();
    expect(screen.queryByText(/74(\.0)? kg/)).toBeNull();
    expect(screen.queryByText(/Hombre/)).toBeNull();
    expect(screen.queryByText(/16 años/)).toBeNull();
    expect(screen.getByLabelText('Estatura: sin dato')).toBeTruthy();
    expect(screen.getByLabelText('Peso: sin dato')).toBeTruthy();
    expect(screen.getByLabelText('Edad: sin dato')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Editar perfil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Recalcular mis metas' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Completar perfil' }));
    expect(onCompletarPerfil).toHaveBeenCalledTimes(1);
  });

  test('Configuración con perfil completo: sin cambios («Editar perfil» y datos reales)', async () => {
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL_COMPLETO} onCompletarPerfil={jest.fn()} />);
    await act(async () => {});
    expect(screen.getByText('178 cm')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Completar perfil' })).toBeNull();
  });
});

describe('CA-5: Nutrición sin perfil ni meta propia', () => {
  test('pide completar el perfil y no muestra una meta de kcal', async () => {
    const onCompletarPerfil = jest.fn();
    await render(<NutricionView comidasExternas={[]} perfilUsuario={{ ...PERFIL_USUARIO_BASE }} onCompletarPerfil={onCompletarPerfil} />);
    await act(async () => {});
    // Spec 152 (CA-1): «Completa tu perfil» solo en Inicio; aquí, «Sin meta de calorías» y un enlace pequeño.
    expect(screen.getByText('Sin meta de calorías')).toBeTruthy();
    expect(screen.queryByText(/Completa tu perfil/)).toBeNull();
    expect(screen.queryAllByText(/\d+ \/ \d+ kcal/)).toHaveLength(0);
    expect(screen.queryAllByText(/según tu perfil/)).toHaveLength(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Completar perfil' }));
    expect(onCompletarPerfil).toHaveBeenCalledTimes(1);
  });

  test('el editor de meta abre vacío (sin la meta del perfil por defecto)', async () => {
    await render(<NutricionView comidasExternas={[]} perfilUsuario={{ ...PERFIL_USUARIO_BASE }} onCompletarPerfil={jest.fn()} />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Editar meta diaria' }));
    const kcal = await screen.findByLabelText('Meta de calorías en kilocalorías');
    expect(kcal.props.value).toBe('');
    expect(screen.getByLabelText('Meta de proteínas en gramos').props.value).toBe('');
    expect(screen.getByText(/La meta automática sale de tu perfil, que aún no está completo/)).toBeTruthy();
  });

  test('con meta manual sí se ve la meta', async () => {
    await guardarMetaNutricion({ modo: 'manual', calorias: 1800, proteinas: 120, carbohidratos: 200, grasas: 60 });
    await render(<NutricionView comidasExternas={[]} perfilUsuario={{ ...PERFIL_USUARIO_BASE }} onCompletarPerfil={jest.fn()} />);
    // Spec 160 (CA-1): sin comidas del día la meta se ve como «Meta: N kcal» (sin el «0 / N kcal»).
    expect(await screen.findByText('Meta: 1800 kcal')).toBeTruthy();
    expect(screen.queryByText('Sin meta de calorías')).toBeNull();
  });

  test('meta de agua: 2000 ml sin perfil (con el perfil por defecto saldría 3 L)', async () => {
    await render(<TarjetaAgua fecha={HOY} metaGuardada={null} perfil={{ ...PERFIL_USUARIO_BASE }} />);
    expect(await screen.findByText('0 ml de 2 L')).toBeTruthy();
  });
});

describe('CA-6: Gemini sin perfil completo', () => {
  const respuestaComida = { nombre: 'Arroz', calorias: 200, proteinas: 4, carbohidratos: 44, grasas: 1 };
  const respuestaFisico = { resumenSimple: 'Bien.', veredicto: 7 };
  const respuestaComparacion = { evolucion: 'Igual.', recomendacionesOptimizacion: ['a'] };
  const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
  const fetchCon = (json) =>
    jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }),
    }));
  const promptEnviado = () =>
    JSON.parse(global.fetch.mock.calls[0][1].body)
      .contents[0].parts.map((p) => p.text || '')
      .join('\n');
  const sinPerfilEnPrompt = (prompt) => {
    expect(prompt).not.toMatch(/182/);
    expect(prompt).not.toMatch(/Hombre/);
  };

  test('comida por foto y por texto', async () => {
    global.fetch = fetchCon(respuestaComida);
    await gemini.analizarComidaConGemini('QUJD', 'Comida', { perfilUsuario: { ...PERFIL_USUARIO_BASE }, entorno: ENTORNO });
    sinPerfilEnPrompt(promptEnviado());

    global.fetch = fetchCon(respuestaComida);
    await gemini.analizarComidaPorTexto('arroz blanco', 'Comida', { perfilUsuario: { ...PERFIL_USUARIO_BASE }, entorno: ENTORNO });
    sinPerfilEnPrompt(promptEnviado());

    // Control: con el alta completa el perfil sí viaja.
    global.fetch = fetchCon(respuestaComida);
    await gemini.analizarComidaPorTexto('arroz blanco', 'Comida', { perfilUsuario: PERFIL_COMPLETO, entorno: ENTORNO });
    expect(promptEnviado()).toMatch(/Estatura: 178 cm/);
  });

  test('Físico: análisis (contexto que arma la vista sin perfil) y comparación', async () => {
    global.fetch = fetchCon(respuestaFisico);
    await gemini.analizarCambioFisicoConGemini(
      ['QUJD'],
      { sinPerfil: true, pesoKg: 80, objetivo: 'Mantenimiento', hora12h: '08:00 AM', momentoDia: 'En ayunas', fechaHoy: HOY },
      { entorno: ENTORNO }
    );
    const prompt = promptEnviado();
    sinPerfilEnPrompt(prompt);
    expect(prompt).toMatch(/80 kg/);

    global.fetch = fetchCon(respuestaComparacion);
    await gemini.compararCambioFisicoConGemini(
      {
        registroActual: { id: 'a', pesoKg: 80, alturaCm: null },
        registroAnterior: { id: 'b', pesoKg: 81 },
        perfilUsuario: { ...PERFIL_USUARIO_BASE },
      },
      { entorno: ENTORNO }
    );
    sinPerfilEnPrompt(promptEnviado());
  });

  test('al completar el alta, onboardingSaltado vuelve a false', async () => {
    await marcarOnboardingSaltado();
    const perfil = await guardarPerfilCompletoUsuario(PERFIL_COMPLETO);
    expect(perfil.onboardingCompletado).toBe(true);
    expect(perfil.onboardingSaltado).toBe(false);
    expect((await cargarPerfilUsuario()).onboardingSaltado).toBe(false);
  });
});
