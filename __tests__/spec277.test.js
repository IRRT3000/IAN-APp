/**
 * Spec 277: la constancia usa tu meta de días de entreno, la meta semanal se guarda al seguir y la estatura
 * del alta entiende «175.5».
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as sonidos from '../src/services/sonidos';
import * as alertas from '../src/utils/alertUtils';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import MenuBienvenida from '../src/components/MenuBienvenida';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { datosSemanaPasada, lineasSemanaPasada, sugerenciaSemana } from '../src/utils/constancia';
import { pasoParaReanudar } from '../src/utils/reanudarAlta';
import { PASO_MEDIDAS, PASO_OBJETIVO } from '../src/components/onboarding/base';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { recargarAreas } from '../src/services/preferenciaAreas';
import { __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { cargarMetaSemanal, recargarMetaCuenta, recargarMetaSemanal } from '../src/services/preferenciaMetaSemanal';
import { avanzarTiempo, escribir, pulsarEtiqueta, pulsarTexto, rellenarYContinuar } from '../test-utils/altaOnboarding';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

// Hoy lunes 2026-11-30: la semana pasada va del lunes 2026-11-23 al domingo 2026-11-29.
const HOY = '2026-11-30';
const TRES_DIAS = 'prueba con 3 días';
const conAgua = (fechas) => Object.fromEntries(fechas.map((f) => [f, { fecha: f, aguaMl: 500, entrenamientos: [] }]));
const conEntreno = (fechas) =>
  Object.fromEntries(fechas.map((f) => [f, { fecha: f, entrenamientos: [{ id: f, ejercicio: 'Sentadilla', fecha: f }] }]));

describe('CA-1: datosSemanaPasada con metaDiasEntreno', () => {
  const resumenPorFecha = { ...conAgua(['2026-11-23']), ...conEntreno(['2026-11-24', '2026-11-26']) };
  test('con meta 5: { meta: 5, dias: 2 }', () => {
    expect(datosSemanaPasada({ resumenPorFecha, hoy: HOY, metaDiasEntreno: 5 }).metaEntreno).toEqual({ meta: 5, dias: 2 });
  });
  test.each([undefined, null, 0, 'x'])('sin meta válida (%p): null', (meta) => {
    expect(datosSemanaPasada({ resumenPorFecha, hoy: HOY, metaDiasEntreno: meta }).metaEntreno).toBeNull();
  });
});

describe('CA-2: lineasSemanaPasada', () => {
  const base = { diasActivos: 2, diasPosibles: 7, kcal: null, peso: null, estudioMin: null };
  test('2 de 5: «Entrenaste 2 de 5 días de tu meta», tras «Activo …»', () => {
    expect(lineasSemanaPasada({ ...base, metaEntreno: { meta: 5, dias: 2 } })).toEqual([
      'Activo 2 de 7 días',
      'Entrenaste 2 de 5 días de tu meta',
    ]);
  });
  test('5 de 5 y 1 de 1: meta cumplida', () => {
    expect(lineasSemanaPasada({ ...base, diasActivos: 5, metaEntreno: { meta: 5, dias: 5 } })[1]).toBe(
      'Meta de entreno cumplida: 5 días con entreno'
    );
    expect(lineasSemanaPasada({ ...base, metaEntreno: { meta: 1, dias: 1 } })[1]).toBe('Meta de entreno cumplida: 1 día con entreno');
  });
  test('sin metaEntreno, las líneas de hoy', () => {
    expect(lineasSemanaPasada({ ...base, metaEntreno: null })).toEqual(['Activo 2 de 7 días']);
  });
  test('con kcal y peso salen 3 líneas', () => {
    // La línea del peso queda fuera por `MAX_DATOS_SEMANA` (Spec 277), no por una regresión de las Specs 256, 258 o 265.
    const datos = {
      ...base,
      diasActivos: 4,
      kcal: { media: 1900, meta: 2000, dias: 4 },
      peso: { cambioKg: -0.3, pesos: 3 },
      metaEntreno: { meta: 5, dias: 3 },
    };
    expect(lineasSemanaPasada(datos)).toEqual([
      'Activo 4 de 7 días',
      'Entrenaste 3 de 5 días de tu meta',
      'Media de 1900 kcal frente a una meta de 2000 kcal',
    ]);
  });
});

describe('CA-3: sugerenciaSemana', () => {
  test('2 de 5: apunta a la meta y nunca «prueba con 3 días»', () => {
    const s = sugerenciaSemana({ diasActivos: 2, diasPosibles: 7, kcal: null, metaEntreno: { meta: 5, dias: 2 } });
    expect(s).toBe('Esta semana, apunta a tus 5 días de entreno.');
    expect(s).not.toContain(TRES_DIAS);
  });
  test('meta cumplida: sigue con las reglas de kcal', () => {
    const s = sugerenciaSemana({
      diasActivos: 2,
      diasPosibles: 7,
      kcal: { media: 2400, meta: 2000, dias: 2 },
      metaEntreno: { meta: 2, dias: 2 },
    });
    expect(s).toBe('Una comida algo más ligera al día te acercará a tu meta de kcal.');
  });
  test('sin meta: igual que hoy', () => {
    expect(sugerenciaSemana({ diasActivos: 2, diasPosibles: 7, kcal: null, metaEntreno: null })).toContain(TRES_DIAS);
  });
});

const prepararPreferencias = async (preferencias) => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(preferencias));
  await recargarAreas();
  await recargarMetaCuenta();
  await recargarMetaSemanal();
};
const limpiarPreferencias = async () => {
  await AsyncStorage.clear();
  await recargarAreas();
  await recargarMetaCuenta();
  await recargarMetaSemanal();
};

describe('CA-4: la tarjeta «Tu semana pasada» con meta de entreno', () => {
  const PERFIL = {
    nombre: 'Andrés',
    sexo: 'Hombre',
    fechaNacimiento: '1996-01-01',
    alturaCm: 180,
    pesoKgActual: 80,
    pesoKgBase: 80,
    objetivo: 'Definición',
    diasEntrenoSemana: 5,
    nivelActividad: 'ligera',
    onboardingCompletado: true,
  };
  const vaciar = async () => {
    await act(async () => {});
    await act(async () => {});
    await act(async () => {});
  };
  beforeEach(async () => {
    await AsyncStorage.clear();
    __reiniciarConstanciaParaTests();
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    global.fetch = jest.fn();
  });
  afterEach(async () => {
    jest.restoreAllMocks();
    delete global.fetch;
    await limpiarPreferencias();
  });

  test('meta 5, cuenta entreno y solo agua 2 días: 0 de 5 y la sugerencia de la meta', async () => {
    await prepararPreferencias({ metaSemanalEntrenos: 5, metaSemanalCuenta: 'entreno' });
    await render(
      <MenuBienvenida
        fechaHoy={HOY}
        areasActivas={['entreno', 'comida', 'agua', 'estudio']}
        entrenamientos={[]}
        resumenAnual={conAgua(['2026-11-24', '2026-11-26'])}
        perfilUsuario={PERFIL}
        datosCargados
        onIrANutricion={jest.fn()}
        onIrAEstudio={jest.fn()}
        onIrAFitnessTracker={jest.fn()}
        onAbrirConfiguracionIA={jest.fn()}
      />
    );
    await vaciar();
    for (let i = 0; i < 5 && !screen.queryByTestId('tarjeta-semana-pasada'); i += 1) {
      await fireEvent.press(screen.getByRole('button', { name: 'Ver otra tarjeta del día' }));
      await vaciar();
    }
    expect(screen.getByText('Entrenaste 0 de 5 días de tu meta')).toBeTruthy();
    expect(screen.getByText('Esta semana, apunta a tus 5 días de entreno.')).toBeTruthy();
    expect(screen.queryByText(new RegExp(TRES_DIAS))).toBeNull();
  });
});

describe('CA-5 y CA-6: la meta semanal se guarda al pulsar «Continuar» en los días', () => {
  const AHORA = new Date(2026, 11, 3, 10, 0, 0);
  const PENDIENTE = {
    sexo: 'Mujer',
    fechaNacimiento: '2002-06-01',
    alturaCm: 160,
    pesoKgActual: 72,
    objetivo: 'Mantenimiento',
    preferenciaProteina: 'auto',
    nivelActividad: 'ligera',
    diasEntrenoSemana: 3,
    onboardingCompletado: true,
    metasPendientes: true,
    fechaInicioEntreno: '2024-01-15',
    metasRespondidas: ['fechaInicioEntreno'],
  };
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(async () => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    await limpiarPreferencias();
  });

  // «Terminar mis metas»: experiencia (ya respondida) → actividad → días.
  const hastaLosDias = async (perfil = PENDIENTE) => {
    await storage.guardarPerfilCompletoUsuario(perfil);
    const vista = await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfil} onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await pulsarTexto('Continuar'); // experiencia
    await pulsarEtiqueta('Actividad Ligera');
    await pulsarTexto('Continuar'); // actividad
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    return vista;
  };

  test('cuenta entreno: elegir 7 y «Continuar» deja la meta en 7 sin «Guardar metas»', async () => {
    await prepararPreferencias({ metaSemanalEntrenos: 3, metaSemanalCuenta: 'entreno' });
    const vista = await hastaLosDias();
    await pulsarEtiqueta('7 días');
    await pulsarTexto('Continuar');
    expect(screen.queryByText('¿Cuántos días entrenas a la semana?')).toBeNull();
    vista.unmount();
    expect(await cargarMetaSemanal()).toBe(7);
  });

  test('cuenta estudio: sigue en 3', async () => {
    await prepararPreferencias({ metaSemanalEntrenos: 3, metaSemanalCuenta: 'estudio' });
    await hastaLosDias();
    await pulsarEtiqueta('7 días');
    await pulsarTexto('Continuar');
    expect(await cargarMetaSemanal()).toBe(3);
  });

  test('sin tocar el número (días ya respondidos, `diasElegidos` false) no se escribe la meta', async () => {
    await prepararPreferencias({ metaSemanalEntrenos: 3, metaSemanalCuenta: 'entreno' });
    const espia = jest.spyOn(preferenciaMetaSemanal, 'guardarMetaSemanal');
    await hastaLosDias({ ...PENDIENTE, diasEntrenoSemana: 6, metasRespondidas: ['fechaInicioEntreno', 'nivelActividad', 'diasEntrenoSemana'] });
    await pulsarTexto('Continuar');
    expect(screen.queryByText('¿Cuántos días entrenas a la semana?')).toBeNull();
    expect(espia).not.toHaveBeenCalled();
    expect(await cargarMetaSemanal()).toBe(3);
  });
});

describe('CA-7: estatura con un decimal', () => {
  const AHORA = new Date(2026, 10, 23, 10, 0, 0);
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const hastaMedidas = async () => {
    await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar'); // nombre
    await rellenarYContinuar(2); // sexo y nacimiento
    expect(screen.getByText('Tu estatura y peso')).toBeTruthy();
  };
  const valorDe = (etiqueta) => screen.getByLabelText(etiqueta).props.value;

  test('tecleando «175.5» el campo muestra «175,5», el IMC con 70 kg es 22,7 y «Continuar» pasa', async () => {
    await hastaMedidas();
    for (const texto of ['1', '17', '175', '175.', '175,5']) await escribir('Estatura en centímetros', texto);
    expect(valorDe('Estatura en centímetros')).toBe('175,5');
    expect(screen.getByLabelText('Estatura en centímetros').props.keyboardType).toBe('decimal-pad');
    await escribir('Peso en kilos', '70');
    expect(screen.getByText('22,7')).toBeTruthy();
    await pulsarTexto('Continuar');
    expect(screen.queryByText(/La estatura va de 120 a 230 cm/)).toBeNull();
    expect(screen.getByText('¿Cuál es tu objetivo?')).toBeTruthy();
  });

  test('«175,5 cm» pegado da 175,5', async () => {
    await hastaMedidas();
    await escribir('Estatura en centímetros', '175,5 cm');
    expect(valorDe('Estatura en centímetros')).toBe('175,5');
  });

  test.each(['119,4', '230,6'])('%s sigue fuera de rango', async (estatura) => {
    await hastaMedidas();
    await escribir('Estatura en centímetros', estatura);
    await escribir('Peso en kilos', '70');
    await pulsarTexto('Continuar');
    expect(screen.getByText('La estatura va de 120 a 230 cm.')).toBeTruthy();
  });
});

describe('CA-7: reanudar un borrador con estatura decimal', () => {
  const COMPLETO = {
    escena: PASO_OBJETIVO,
    nombre: 'Nico',
    sexo: 'Hombre',
    anioNac: 2000,
    mesNac: 3,
    diaNac: 14,
    estaturaCm: 175.5,
    pesoInicialKg: 70,
    pesoObjetivoKg: null,
    anioInicio: 2025,
    mesInicio: 1,
    diaInicio: 10,
    objetivo: null,
    sinEntreno: false,
    diasEntrenoSemana: 3,
    diasElegidos: false,
    preferenciaProteina: 'auto',
  };
  const opciones = { anioActual: 2026, hoyISO: '2026-11-23' };
  test('175.5 se reanuda tras las medidas; 119.4 vuelve a las medidas', () => {
    expect(pasoParaReanudar(COMPLETO, opciones)).not.toBe(PASO_MEDIDAS);
    expect(pasoParaReanudar(COMPLETO, opciones)).toBe(PASO_OBJETIVO);
    expect(pasoParaReanudar({ ...COMPLETO, estaturaCm: 119.4 }, opciones)).toBe(PASO_MEDIDAS);
  });
});
