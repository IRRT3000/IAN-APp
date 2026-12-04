/**
 * Spec 267: metas para quien no hace pesas, y metas semanales que no se cruzan.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import * as storage from '../src/services/storage';
import { detalleMetaNutricional } from '../src/utils/metaNutricional';
import { metaPropuesta } from '../src/utils/gastoAdaptativo';
import { avisoMetaPorPeso, resolverMetaParaMostrar } from '../src/utils/useMetaNutricionActiva';
import { anunciar, vaciarAnuncios } from '../src/utils/accesibilidad';
import RegionAnuncios from '../src/components/base/RegionAnuncios';
import TarjetaCardio from '../src/components/entrenamientos/TarjetaCardio';
import EntrenamientosView from '../src/components/EntrenamientosView';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { recargarAreas } from '../src/services/preferenciaAreas';
import { cargarMetaSemanal, recargarMetaCuenta, recargarMetaSemanal } from '../src/services/preferenciaMetaSemanal';
import { avanzarTiempo, pulsarEtiqueta, pulsarTexto, rellenarPasoActual, rellenarYContinuar } from '../test-utils/altaOnboarding';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = new Date(2026, 11, 3);
const AHORA = new Date(2026, 11, 3, 10, 0, 0);

// Lupita: Mujer, 24 años, 160 cm, 72 kg, Definición, actividad ligera, 3 días. Peso de referencia 64 kg.
const LUPITA = {
  sexo: 'Mujer',
  fechaNacimiento: '2002-06-01',
  alturaCm: 160,
  pesoKgActual: 72,
  objetivo: 'Definición',
  preferenciaProteina: 'auto',
  nivelActividad: 'ligera',
  diasEntrenoSemana: 3,
  onboardingCompletado: true,
};
const cerca = (valor, esperado) => expect(Math.abs(valor - esperado)).toBeLessThanOrEqual(1);
const proteina = (perfil) => detalleMetaNutricional(perfil, HOY).proteinas;

describe('CA-1: proteína sin pesas', () => {
  test('Lupita: «No hago pesas» y 0 días dan 102 g; con 3 días en automático sigue en 128 g', () => {
    cerca(proteina({ ...LUPITA, preferenciaProteina: 'sin_pesas' }), 102);
    cerca(proteina({ ...LUPITA, diasEntrenoSemana: 0 }), 102);
    cerca(proteina(LUPITA), 128);
  });
  test('con «No hago pesas», Mantenimiento usa 1,2 g/kg y Volumen 1,4 g/kg', () => {
    cerca(proteina({ ...LUPITA, preferenciaProteina: 'sin_pesas', objetivo: 'Mantenimiento' }), 64 * 1.2);
    cerca(proteina({ ...LUPITA, preferenciaProteina: 'sin_pesas', objetivo: 'Volumen' }), 64 * 1.4);
  });
  test('una preferencia explícita se respeta (Alta con 0 días: 2,0 g/kg)', () => {
    cerca(proteina({ ...LUPITA, preferenciaProteina: 'alta', diasEntrenoSemana: 0 }), 128);
  });
  test('60+ sedentario en automático sigue en 1,2 g/kg (prioridad sobre sin pesas)', () => {
    const mayor = { ...LUPITA, fechaNacimiento: '1960-01-01', nivelActividad: 'sedentaria' };
    cerca(proteina(mayor), 64 * 1.2);
    cerca(proteina({ ...mayor, diasEntrenoSemana: 0 }), 64 * 1.2);
  });
});

describe('CA-2: la revisión semanal usa la misma proteína', () => {
  test('metaPropuesta con «No hago pesas» usa 1,6 g/kg en Definición', () => {
    const perfil = { ...LUPITA, preferenciaProteina: 'sin_pesas' };
    const propuesta = metaPropuesta({ estimacion: { gasto: 2000 }, perfil, metaActiva: null, fechaReferencia: HOY });
    expect(propuesta.proteinas).toBe(detalleMetaNutricional(perfil, HOY).proteinas);
    cerca(propuesta.proteinas, 102);
  });
});

describe('CA-3: opción «No hago pesas»', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('sanearCamposMeta conserva «sin_pesas»', () => {
    expect(storage.sanearCamposMeta({ preferenciaProteina: 'sin_pesas' }).preferenciaProteina).toBe('sin_pesas');
  });

  test('el paso de proteína ofrece la opción y ya no dice «para quien entrena fuerza»', async () => {
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={LUPITA} onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await pulsarTexto('Continuar'); // actividad
    await pulsarTexto('Continuar'); // días
    await pulsarTexto('Continuar'); // ritmo (Definición)
    expect(screen.getByText('¿Cuánta proteína quieres comer?')).toBeTruthy();
    expect(screen.getByLabelText('Proteína No hago pesas')).toBeTruthy();
    expect(screen.getByText('Entre 1,2 y 1,6 g por kilo, según tu objetivo.')).toBeTruthy();
    expect(screen.getByText('Si no haces pesas, elige «No hago pesas»: necesitas menos.')).toBeTruthy();
    expect(screen.queryByText(/para quien entrena fuerza/)).toBeNull();
  });
});

describe('CA-4: cardio y meta', () => {
  const zumba = { id: 'c1', tipo: 'cardio', actividad: 'baile', ejercicio: 'Baile o zumba', minutos: 50, fecha: '2026-12-03' };
  test('con estimación explica que la meta ya cuenta la actividad', async () => {
    await render(<TarjetaCardio item={zumba} pesoKg={64} onEditar={jest.fn()} onBorrar={jest.fn()} />);
    expect(screen.getByText(/^Cardio · unas \d+/)).toBeTruthy();
    expect(screen.getByText('Tu meta ya cuenta tu actividad.')).toBeTruthy();
  });
  test('sin estimación no aparece', async () => {
    await render(<TarjetaCardio item={zumba} onEditar={jest.fn()} onBorrar={jest.fn()} />);
    expect(screen.queryByText('Tu meta ya cuenta tu actividad.')).toBeNull();
  });
});

describe('CA-5: aviso de meta ajustada por el peso', () => {
  const despues = { ...LUPITA, pesoKgActual: 66 };
  test('si las kcal automáticas cambian, dice la meta nueva', () => {
    const antes = resolverMetaParaMostrar(LUPITA, { modo: 'auto' }).calorias;
    const nueva = resolverMetaParaMostrar(despues, { modo: 'auto' }).calorias;
    expect(nueva).not.toBe(antes);
    expect(avisoMetaPorPeso(LUPITA, despues, { modo: 'auto' })).toBe(`Tu meta se ajustó a ${nueva} kcal por tu nuevo peso`);
  });
  test('mismo peso, meta manual o perfil incompleto: null', () => {
    expect(avisoMetaPorPeso(LUPITA, { ...LUPITA }, { modo: 'auto' })).toBeNull();
    const manual = { modo: 'manual', calorias: 1800, proteinas: 100, carbohidratos: 200, grasas: 60 };
    expect(avisoMetaPorPeso(LUPITA, despues, manual)).toBeNull();
    expect(avisoMetaPorPeso({ ...LUPITA, onboardingCompletado: false }, despues, { modo: 'auto' })).toBeNull();
  });
});

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 10; i += 1) await Promise.resolve();
  });
const preparar = async (preferencias) => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(preferencias));
  await recargarAreas();
  await recargarMetaCuenta();
  await recargarMetaSemanal();
};

describe('CA-6: los días de entreno no tocan una meta semanal de otro tipo', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(async () => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    await AsyncStorage.clear();
    await recargarMetaCuenta();
    await recargarMetaSemanal();
  });

  const guardarConDosDias = async () => {
    const perfil = { ...LUPITA, objetivo: 'Mantenimiento' };
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfil} onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await pulsarTexto('Continuar'); // actividad
    await pulsarEtiqueta('2 días');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(2); // proteína y grasa
    await pulsarTexto('Guardar metas');
  };

  test('con la meta contando estudio, sigue en 3', async () => {
    await preparar({ metaSemanalEntrenos: 3, metaSemanalCuenta: 'estudio' });
    await guardarConDosDias();
    expect(await cargarMetaSemanal()).toBe(3);
  });
  test('con la meta contando entrenos, pasa a 2', async () => {
    await preparar({ metaSemanalEntrenos: 3, metaSemanalCuenta: 'entreno' });
    await guardarConDosDias();
    expect(await cargarMetaSemanal()).toBe(2);
  });
});

describe('CA-7: en Entrenos solo sale la meta semanal de entreno', () => {
  afterEach(async () => {
    await AsyncStorage.clear();
    await recargarAreas();
    await recargarMetaCuenta();
    await recargarMetaSemanal();
  });
  const hoy = storage.obtenerFechaLocal();
  const resumen = { [hoy]: { fecha: hoy, minutosEstudio: 30, comidasCount: 1, aguaMl: 0 } };
  const montarEntrenos = async () => {
    await render(
      <EntrenamientosView entrenamientos={[]} diasConActividad={[]} onEntrenamientosActualizados={jest.fn()} resumenHabitos={resumen} />
    );
    await vaciar();
  };

  test.each(['estudio', 'cualquiera'])('con la cuenta «%s» no hay fila «Semana»', async (cuenta) => {
    await preparar({ metaSemanalEntrenos: 3, metaSemanalCuenta: cuenta });
    await montarEntrenos();
    expect(screen.queryByText(/Meta cumplida/)).toBeNull();
    expect(screen.queryByText(/de 3 entrenos esta semana/)).toBeNull();
  });
  test('con la cuenta «entreno» sí sale', async () => {
    await preparar({ metaSemanalEntrenos: 3, metaSemanalCuenta: 'entreno' });
    await montarEntrenos();
    // Spec 292 (CA-1): cifra principal «0» + «de 3 entrenos esta semana».
    expect(screen.getByLabelText('Esta semana: 0 de 3 días')).toBeTruthy();
    expect(screen.getByText('de 3 entrenos esta semana')).toBeTruthy();
  });
});

describe('CA-8: experiencia con comas', () => {
  test('tres partes, dos partes y una', () => {
    expect(storage.calcularTiempoEntrenando(HOY, '2023-09-01').texto).toBe('3 años, 3 meses y 2 días');
    expect(storage.calcularTiempoEntrenando(new Date(2026, 9, 29), '2025-11-01').texto).toBe('11 meses y 28 días');
    expect(storage.calcularTiempoEntrenando(HOY, '2024-12-03').texto).toBe('2 años');
  });
});

describe('CA-9: sin «Recién iniciado» antes de responder', () => {
  const PENDIENTE = { ...LUPITA, fechaInicioEntreno: '2026-12-03', metasPendientes: true };
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('la fecha empieza vacía y la tarjeta sale al elegir; se guarda como respondida', async () => {
    await storage.guardarPerfilCompletoUsuario(PENDIENTE);
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={PENDIENTE} onCerrar={jest.fn()} />);
    await avanzarTiempo();
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    expect(screen.queryByText('Recién iniciado')).toBeNull();
    expect(screen.queryByText('Tiempo entrenando')).toBeNull();
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    expect(screen.getByText('Tiempo entrenando')).toBeTruthy();
    await pulsarTexto('Continuar');
    expect(screen.getByText('¿Cuánto te mueves fuera del gimnasio?')).toBeTruthy();
    const perfil = await storage.cargarPerfilUsuario();
    expect(perfil.metasRespondidas).toContain('fechaInicioEntreno');
    expect(perfil.fechaInicioEntreno).toBe('2026-12-03');
  });

  test('una fecha ya respondida aparece elegida al volver a entrar', async () => {
    const respondida = { ...PENDIENTE, fechaInicioEntreno: '2024-01-15', metasRespondidas: ['fechaInicioEntreno'] };
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={respondida} onCerrar={jest.fn()} />);
    await avanzarTiempo();
    expect(screen.getByText('Tiempo entrenando')).toBeTruthy();
    expect(screen.getByText(/^INICIO: /)).toBeTruthy();
    expect(screen.queryByText('Recién iniciado')).toBeNull();
  });
});

describe('CA-10: sin «Paso 5» en «Perfil listo»', () => {
  const plataformaOriginal = Platform.OS;
  afterEach(() => {
    Platform.OS = plataformaOriginal;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('vaciarAnuncios deja la región de la web sin texto', async () => {
    Platform.OS = 'web';
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    await render(<RegionAnuncios />);
    await act(async () => {
      anunciar('Paso 5');
      await jest.advanceTimersByTimeAsync(60);
    });
    expect(screen.getByText('Paso 5')).toBeTruthy();
    await act(async () => {
      vaciarAnuncios();
      await jest.advanceTimersByTimeAsync(100);
    });
    expect(screen.queryByText('Paso 5')).toBeNull();
  });

  test('la celebración no muestra ningún «Paso N»', async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar'); // Nombre (opcional)
    await rellenarYContinuar(3); // Sexo, Nacimiento y Medidas
    await rellenarPasoActual(); // Objetivo
    await pulsarTexto('Guardar perfil');
    expect(screen.getByRole('header', { name: 'Perfil listo' })).toBeTruthy();
    expect(screen.queryByText(/Paso \d/)).toBeNull();
    expect(screen.queryByLabelText(/Paso \d/)).toBeNull();
  });
});
