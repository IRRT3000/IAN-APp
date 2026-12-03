/**
 * Spec 116 en pantalla: CA-1 (ventana en Inicio y Entrenos), CA-2 («Bienvenido de vuelta»), CA-3 («Tu semana
 * pasada» y «Saltar») y CA-4 («Explicar mi semana» con Gemini simulado). Claves falsas; `fetch` nunca se llama.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertas from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { obtenerFechaLocal, STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { CLAVE_CONSTANCIA, __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { guardarAreas } from '../src/services/preferenciaAreas';
import { sumarDias } from '../src/utils/tendenciaPeso';

const SecureStore = require('expo-secure-store');

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const CLAVE = 'clave-de-prueba-1234567890';
const LUNES = '2026-11-30';
const MIERCOLES = '2026-12-02';
const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-01',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  objetivo: 'Definición',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const EXPLICACION = { explicacion: 'Fue una semana constante: 4 días con registro.', sugerencia: 'Anota también la cena.' };

const resumenCon = (fechas, extra = { comidasCount: 3, calorias: 1900 }) =>
  Object.fromEntries(fechas.map((f) => [f, { fecha: f, entrenamientos: [], ...extra }]));

let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  __reiniciarConstanciaParaTests();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
  global.fetch = jest.fn();
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
};
const conClave = () => jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);

// Spec 158: sin Ánimo ni Sueño en las áreas no hay check-in pendiente, que ganaría la tarjeta del día.
const AREAS_SIN_CHECKIN = ['entreno', 'comida', 'agua', 'estudio'];
// Spec 158: la ventana vive en «Tu constancia» (cifra y resumen accesible), ya no en una línea aparte.
const ventana = (texto) => screen.getByLabelText(new RegExp(`^Tu constancia\\. ${texto}[,.]`));
// Spec 158: con otra tarjeta del día delante, «Otra» lleva hasta la que se busca.
const irATarjeta = async (testID) => {
  for (let i = 0; i < 5 && !screen.queryByTestId(testID); i += 1) {
    await fireEvent.press(screen.getByRole('button', { name: 'Ver otra tarjeta del día' }));
    await vaciar();
  }
  return screen.getByTestId(testID);
};

const inicio = (props = {}) => (
  <MenuBienvenida
    fechaHoy={LUNES}
    areasActivas={AREAS_SIN_CHECKIN}
    entrenamientos={[]}
    resumenAnual={{}}
    perfilUsuario={PERFIL}
    datosCargados
    onIrANutricion={jest.fn()}
    onIrAEstudio={jest.fn()}
    onIrAFitnessTracker={jest.fn()}
    onAbrirConfiguracionIA={jest.fn()}
    {...props}
  />
);

describe('CA-1: ventana móvil', () => {
  test('Inicio: «Activo 9 de los últimos 14 días»', async () => {
    const fechas = [1, 2, 3, 5, 6, 8, 10, 12, 13].map((d) => sumarDias(LUNES, -d));
    await render(inicio({ resumenAnual: resumenCon(fechas), actividadTotal: { total: 40, primera: '2026-01-10', hoyContado: false } }));
    await vaciar();
    expect(ventana('Activo 9 de los últimos 14 días')).toBeTruthy();
  });

  // Spec 282 (CA-4): sin denominador mientras la ventana es corta.
  test('Inicio: historial corto, «Activo 3 días desde tu primer registro»', async () => {
    const fechas = [sumarDias(LUNES, -4), sumarDias(LUNES, -2), sumarDias(LUNES, -1)];
    await render(inicio({ resumenAnual: resumenCon(fechas), actividadTotal: { total: 3, primera: fechas[0], hoyContado: false } }));
    await vaciar();
    expect(ventana('Activo 3 días desde tu primer registro')).toBeTruthy();
  });

  test('Inicio: con 0 días no aparece', async () => {
    await render(inicio({ resumenAnual: resumenCon([sumarDias(LUNES, -40)]) }));
    await vaciar();
    expect(screen.queryByLabelText(/^Tu constancia\. Activo/)).toBeNull();
  });

  test('Inicio, 5 de enero: cuenta diciembre con `resumenReciente`', async () => {
    const hoy = '2027-01-05';
    const fechas = ['2026-12-23', '2026-12-28', '2026-12-30', '2027-01-02', '2027-01-04'];
    await render(
      inicio({
        fechaHoy: hoy,
        resumenAnual: resumenCon(['2027-01-02', '2027-01-04']),
        resumenReciente: resumenCon(fechas),
        actividadTotal: { total: 90, primera: '2026-03-01', hoyContado: false },
      })
    );
    await vaciar();
    expect(ventana('Activo 5 de los últimos 14 días')).toBeTruthy();
  });

  test('Entrenos: solo los días con entreno', async () => {
    const hoy = obtenerFechaLocal();
    const e = (fecha, id) => ({ id, ejercicio: 'Sentadilla', fecha, creadoEn: 1, series: 1, repeticiones: 5, pesoMaximo: 60, seriesDetalle: [{ peso: 60, repeticiones: 5 }] });
    await render(<EntrenamientosView entrenamientos={[e(hoy, 'a'), e(sumarDias(hoy, -3), 'b'), e(sumarDias(hoy, -3), 'c')]} />);
    await vaciar();
    // Spec 282 (CA-5): con la ventana corta, Entrenos no muestra la línea (ya está la fila de la semana).
    expect(screen.queryByTestId('linea-ventana-entrenos')).toBeNull();
  });
});

describe('CA-2: «Bienvenido de vuelta»', () => {
  const ultima = sumarDias(LUNES, -4);
  const propsRegreso = {
    resumenAnual: resumenCon([sumarDias(LUNES, -20), ultima]),
    actividadTotal: { total: 23, primera: '2026-05-01', hoyContado: false },
    cambiosFisicos: [
      { id: 'p1', fecha: '2026-09-01', pesoKg: 84, creadoEn: 1 },
      { id: 'p2', fecha: '2026-10-01', pesoKg: 82, creadoEn: 2 },
      { id: 'p3', fecha: '2026-11-01', pesoKg: 80, creadoEn: 3 },
    ],
  };

  test('tras 4 días, logros reales sin ceros; «Gracias» la cierra y sigue cerrada al volver', async () => {
    const vista = await render(inicio(propsRegreso));
    await vaciar();
    expect(screen.getByText('Esto ya lo lograste:')).toBeTruthy();
    expect(screen.getByText('Llevas 23 días registrados en total')).toBeTruthy();
    expect(screen.getByText(/Has bajado [\d,]+\skg desde que empezaste/)).toBeTruthy();
    expect(within(screen.getByTestId('tarjeta-regreso')).queryByText(/(^|\s)0( |$)/)).toBeNull();
    // El saludo sigue en Siguiente acción y la semanal no sale a la vez.
    expect(screen.getByText(/Qué bueno verte de nuevo/)).toBeTruthy();
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Gracias, cerrar lo que ya lograste' }));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-regreso')).toBeNull();
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_CONSTANCIA)).regresoCerradoTrasActividad).toBe(ultima);
    await vista.unmount();

    await render(inicio(propsRegreso));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-regreso')).toBeNull();
  });

  test('«Gracias» sin check-in pendiente pasa a la prioridad del día, no al check-in', async () => {
    // Sin Ánimo ni Sueño en las áreas no hay check-in pendiente (un check-in de hoy ya quitaría el regreso).
    await render(inicio(propsRegreso));
    await vaciar();
    expect(screen.getByTestId('tarjeta-regreso')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Gracias, cerrar lo que ya lograste' }));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-regreso')).toBeNull();
    expect(screen.queryByTestId('animos')).toBeNull();
    const sustituta =
      screen.queryByTestId('tarjeta-semana-pasada') ??
      screen.queryByTestId('boton-consejo-ia') ??
      screen.queryByTestId('tarjeta-descubrimientos');
    expect(sustituta).toBeTruthy();
  });

  test('un regreso nuevo (otra última actividad) la vuelve a mostrar', async () => {
    await AsyncStorage.setItem(
      CLAVE_CONSTANCIA,
      JSON.stringify({ regresoCerradoTrasActividad: sumarDias(LUNES, -30), semanaSaltada: null, explicaciones: {} })
    );
    await render(inicio(propsRegreso));
    await vaciar();
    expect(screen.getByTestId('tarjeta-regreso')).toBeTruthy();
  });

  test('del 22 al 31 de enero: la última actividad de diciembre sale de `actividadTotal`', async () => {
    await render(
      inicio({
        fechaHoy: '2027-01-25',
        resumenAnual: {},
        actividadTotal: { total: 12, primera: '2026-09-01', ultimaAntesDeHoy: '2026-12-28', hoyContado: false },
      })
    );
    await vaciar();
    expect(screen.getByText(/Qué bueno verte de nuevo/)).toBeTruthy();
    expect(screen.getByText('Llevas 12 días registrados en total')).toBeTruthy();
  });

  test('sin logros no sale y queda solo la Siguiente acción', async () => {
    await render(inicio({ ...propsRegreso, actividadTotal: { total: 0, primera: null, hoyContado: false }, cambiosFisicos: [] }));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-regreso')).toBeNull();
    expect(screen.getByText(/Qué bueno verte de nuevo/)).toBeTruthy();
  });
});

describe('CA-3: «Tu semana pasada»', () => {
  const semanaPasada = ['2026-11-23', '2026-11-24', '2026-11-26', '2026-11-29'];
  const props = { resumenAnual: resumenCon([...semanaPasada]) };

  test('el lunes sale con los datos de la semana anterior; «Saltar» la oculta tras reiniciar', async () => {
    const vista = await render(inicio(props));
    await vaciar();
    expect(screen.getByText('Tu semana pasada')).toBeTruthy();
    expect(screen.getByText('Activo 4 de 7 días')).toBeTruthy();
    expect(screen.getByText('Media de 1900\u00A0kcal frente a una meta de 2000\u00A0kcal')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Saltar tu semana pasada' }));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
    await vista.unmount();

    // «Reinicio»: otra vez montada el miércoles de la misma semana, sigue oculta.
    const otra = await render(inicio({ ...props, fechaHoy: MIERCOLES }));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
    await otra.unmount();

    // La semana siguiente vuelve a salir (con la semana del 30 de noviembre).
    await render(inicio({ resumenAnual: resumenCon([LUNES, MIERCOLES]), fechaHoy: '2026-12-07' }));
    await vaciar();
    expect(screen.getByTestId('tarjeta-semana-pasada')).toBeTruthy();
    expect(screen.getByText('Activo 2 de 7 días')).toBeTruthy();
  });

  test('tras «Restaurar respaldo» (sube `versionConstancia`) relee la clave sin remontar Inicio', async () => {
    const vista = await render(inicio({ ...props, versionConstancia: 0 }));
    await vaciar();
    expect(screen.getByTestId('tarjeta-semana-pasada')).toBeTruthy();
    await AsyncStorage.setItem(
      CLAVE_CONSTANCIA,
      JSON.stringify({ regresoCerradoTrasActividad: null, semanaSaltada: '2026-11-23', explicaciones: {} })
    );
    await vista.rerender(inicio({ ...props, versionConstancia: 1 }));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
  });

  test('el miércoles, sin haberla saltado, sí aparece', async () => {
    await render(inicio({ ...props, fechaHoy: MIERCOLES, resumenAnual: resumenCon([...semanaPasada, LUNES]) }));
    await vaciar();
    // Spec 158: de miércoles a domingo la semana pasada no tiene prioridad, pero sigue a mano con «Otra».
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
    expect(await irATarjeta('tarjeta-semana-pasada')).toBeTruthy();
  });

  test('sin actividad la semana pasada no sale', async () => {
    await render(inicio({ resumenAnual: resumenCon(['2026-11-10']) }));
    await vaciar();
    expect(screen.queryByTestId('tarjeta-semana-pasada')).toBeNull();
  });

  test('lunes 4 de enero: sale con la última semana de diciembre', async () => {
    await render(
      inicio({
        fechaHoy: '2027-01-04',
        resumenAnual: resumenCon(['2027-01-03']),
        resumenReciente: resumenCon(['2026-12-28', '2026-12-30', '2027-01-03']),
      })
    );
    await vaciar();
    expect(screen.getByText('Activo 3 de 7 días')).toBeTruthy();
  });
});

describe('CA-4: «Explicar mi semana»', () => {
  const props = { resumenAnual: resumenCon(['2026-11-23', '2026-11-24', '2026-11-26', '2026-11-29']) };

  test('con clave: muestra la explicación y la guarda para esa semana', async () => {
    conClave();
    const espia = jest.spyOn(gemini, 'explicarSemanaConGemini').mockResolvedValue({ explicacion: EXPLICACION, modeloUsado: 'm' });
    // Spec 265 (CA-7): las áreas guardadas, las mismas que recibe Inicio, firman la explicación.
    await guardarAreas(AREAS_SIN_CHECKIN);
    const vista = await render(inicio(props));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar mi semana con IA' }));
    await vaciar();
    expect(screen.getByText(EXPLICACION.explicacion)).toBeTruthy();
    expect(screen.getByText(EXPLICACION.sugerencia)).toBeTruthy();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia.mock.calls[0][0]).toMatchObject({ lunes: '2026-11-23', diasActivos: 4, objetivo: 'Definición' });
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_CONSTANCIA)).explicaciones['2026-11-23']).toEqual({
      ...EXPLICACION,
      firma: 'entreno,comida,agua,estudio|fisico',
    });
    await vista.unmount();

    await render(inicio(props));
    await vaciar();
    expect(screen.getByText(EXPLICACION.explicacion)).toBeTruthy();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Listo, ocultar tu semana pasada' })).toBeTruthy();
  });

  test('un fallo que no es de Gemini muestra un mensaje claro, no el técnico', async () => {
    conClave();
    jest.spyOn(gemini, 'explicarSemanaConGemini').mockRejectedValue(new Error('QuotaExceededError: setItem'));
    await render(inicio(props));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar mi semana con IA' }));
    await vaciar();
    expect(espiaAlerta).toHaveBeenCalledWith(
      'No se pudo explicar tu semana',
      'No se pudo guardar la explicación. Inténtalo de nuevo.',
      expect.any(Array)
    );
  });

  test('sin clave: el botón está apagado y hay 0 llamadas', async () => {
    const espia = jest.spyOn(gemini, 'explicarSemanaConGemini');
    await render(inicio(props));
    await vaciar();
    const boton = screen.getByRole('button', { name: 'Explicar mi semana con IA. No disponible: activa la IA gratis en Configuración.' });
    expect(boton.props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(boton);
    await vaciar();
    expect(espia).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('una respuesta fuera del esquema muestra el error y no guarda nada', async () => {
    conClave();
    // El motor real con una respuesta que no cumple el esquema, sin esperas entre reintentos.
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ explicacion: 5 }) }] } }] }),
    }));
    const original = gemini.explicarSemanaConGemini;
    jest.spyOn(gemini, 'explicarSemanaConGemini').mockImplementation((c) => original(c, { entorno: ENTORNO }));
    await render(inicio(props));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar mi semana con IA' }));
    for (let i = 0; i < 10 && espiaAlerta.mock.calls.length === 0; i += 1) await vaciar();
    expect(espiaAlerta).toHaveBeenCalledWith(
      'No se pudo explicar tu semana',
      'Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.',
      expect.any(Array)
    );
    expect(global.fetch).toHaveBeenCalled();
    expect(global.fetch.mock.calls[0][0]).not.toContain(CLAVE);
    expect(await AsyncStorage.getItem(CLAVE_CONSTANCIA)).toBeNull();
    expect(screen.queryByTestId('explicacion-semana')).toBeNull();
  });
});
