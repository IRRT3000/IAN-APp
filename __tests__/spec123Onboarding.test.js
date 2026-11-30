/**
 * Spec 123 (CA-6): «No entreno: solo quiero cuidar mi salud» en el alta, sin la pregunta de proteína, y la
 * edición con Entreno desmarcado.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as accesibilidad from '../src/utils/accesibilidad';
import * as preferenciaMetaAgua from '../src/services/preferenciaMetaAgua';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { PASO_PROTEINA, pasosDelFlujo, textoDuracionAlta } from '../src/components/onboarding/base';
import { AREAS_SALUD, TODAS_LAS_AREAS, cargarAreas, guardarAreas, recargarAreas } from '../src/services/preferenciaAreas';
import { avanzarTiempo, pulsarEtiqueta, pulsarTexto, rellenarYContinuar } from '../test-utils/altaOnboarding';

const AHORA = new Date(2026, 10, 23, 10, 0, 0);
const HOY_ISO = '2026-11-23';
const ENLACE = 'No entreno: solo quiero cuidar mi salud';
const SIN_ENTRENO = ['comida', 'agua', 'estudio', 'animo', 'sueno'];
const PERFIL_COMPLETO = {
  nombre: 'Rosa',
  sexo: 'Mujer',
  fechaNacimiento: '1958-04-12',
  alturaCm: 160,
  pesoKgBase: 68,
  fechaInicioEntreno: '2024-01-15',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};

let guardado;
let anunciar;

beforeEach(async () => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  await AsyncStorage.clear();
  await recargarAreas();
  guardado = jest
    .spyOn(storage, 'guardarPerfilCompletoUsuario')
    .mockImplementation(async (perfil) => ({ ...perfil, onboardingCompletado: true, id: 'perfil-prueba' }));
  anunciar = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
  jest.spyOn(accesibilidad, 'anunciarError').mockImplementation(() => {});
  jest.spyOn(preferenciaMetaAgua, 'guardarMetaAgua').mockResolvedValue(2000);
  jest.spyOn(storage, 'guardarMetaNutricion').mockResolvedValue({ modo: 'auto' });
  jest.spyOn(storage, 'cargarMetaNutricion').mockResolvedValue({ modo: 'auto' });
  jest.spyOn(preferenciaMetaSemanal, 'cargarMetaSemanal').mockResolvedValue(3);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const montar = async (props = {}) => {
  const r = await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} {...props} />);
  await avanzarTiempo();
  return r;
};

const hastaExperiencia = async () => {
  await pulsarTexto('Empezar');
  await rellenarYContinuar(4);
  expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
};

describe('CA-6: alta con «No entreno»', () => {
  test('guarda la fecha de hoy, aplica el atajo, no pregunta la proteína y el contador dice n − 1', async () => {
    const onCompletado = jest.fn();
    await montar({ onCompletado });
    await hastaExperiencia();
    expect(screen.getByText('PASO 5 / 11')).toBeTruthy();

    await pulsarEtiqueta(ENLACE);
    expect(screen.getByText('¿Cuál es tu objetivo?')).toBeTruthy();
    expect(screen.getByText('PASO 6 / 10')).toBeTruthy();
    expect(anunciar).toHaveBeenLastCalledWith('Paso 6 de 10');
    expect(await cargarAreas()).toEqual(AREAS_SALUD);

    await rellenarYContinuar(1, { objetivo: 'Mantenimiento' });
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(guardado.mock.calls[0][0].fechaInicioEntreno).toBe(HOY_ISO);

    await rellenarYContinuar(2); // actividad y días
    expect(screen.queryByText('¿Cuánta proteína quieres comer?')).toBeNull();
    expect(screen.getByText('¿Sabes tu porcentaje de grasa?')).toBeTruthy();
    expect(screen.getByText('PASO 9 / 10')).toBeTruthy();
    await pulsarTexto('Continuar');
    expect(screen.getByText('PASO 10 / 10')).toBeTruthy();
    await pulsarTexto('Guardar perfil');
    expect(screen.getByRole('header', { name: 'PERFIL LISTO' })).toBeTruthy();
    expect(screen.queryByText(/^Desde /)).toBeNull();
    // La preferencia de proteína queda automática.
    const conProteina = guardado.mock.calls.map((c) => c[0]).find((p) => 'preferenciaProteina' in p);
    expect(conProteina.preferenciaProteina).toBe('auto');
  });

  test('volver atrás y elegir una fecha deshace el atajo: vuelven las seis áreas y la proteína', async () => {
    await montar();
    await hastaExperiencia();
    await pulsarEtiqueta(ENLACE);
    expect(await cargarAreas()).toEqual(AREAS_SALUD);
    await pulsarEtiqueta('Atrás');
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    expect(await cargarAreas()).toEqual(TODAS_LAS_AREAS);
    expect(screen.getByText('PASO 5 / 11')).toBeTruthy();
  });

  test('deshacer el atajo devuelve las áreas que había antes, no siempre las seis (revisión)', async () => {
    await guardarAreas(['comida', 'estudio']);
    await montar();
    await hastaExperiencia();
    await pulsarEtiqueta(ENLACE);
    expect(await cargarAreas()).toEqual(AREAS_SALUD);
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    expect(await cargarAreas()).toEqual(['comida', 'estudio']);
  });

  test('el enlace no aparece al editar el perfil', async () => {
    await montar({ modoEdicion: true, perfilInicial: PERFIL_COMPLETO, areasActivas: SIN_ENTRENO });
    await rellenarYContinuar(4);
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    expect(screen.queryByLabelText(ENLACE)).toBeNull();
  });
});

describe('CA-6: Entreno desmarcado', () => {
  test('el flujo quita la proteína en el alta y en «Recalcular»; la edición conserva la fecha', () => {
    expect(pasosDelFlujo({ objetivo: 'Mantenimiento', sinEntreno: true })).not.toContain(PASO_PROTEINA);
    expect(pasosDelFlujo({ objetivo: 'Mantenimiento', sinEntreno: true })).toHaveLength(10);
    expect(pasosDelFlujo({ modo: 'metas', objetivo: 'Mantenimiento', sinEntreno: true })).toHaveLength(4);
    expect(pasosDelFlujo({ modoEdicion: true, sinEntreno: true })).toHaveLength(6);
    expect(textoDuracionAlta({ sinEntreno: true })).toMatch(/^Son 10 preguntas, 11 si/);
    expect(textoDuracionAlta()).toMatch(/^Son 11 preguntas, 12 si/);
  });

  test('«Recalcular» con Entreno desmarcado no pregunta la proteína', async () => {
    await montar({ modo: 'metas', perfilInicial: PERFIL_COMPLETO, areasActivas: SIN_ENTRENO });
    expect(screen.getByText('PASO 1 / 4')).toBeTruthy();
    await rellenarYContinuar(2);
    expect(screen.getByText('¿Sabes tu porcentaje de grasa?')).toBeTruthy();
  });

  test('«Recalcular» con Entreno desmarcado conserva la proteína elegida antes', async () => {
    await montar({
      modo: 'metas',
      perfilInicial: { ...PERFIL_COMPLETO, preferenciaProteina: 'alta', nivelActividad: 'ligera', diasEntrenoSemana: 3 },
      areasActivas: SIN_ENTRENO,
    });
    await rellenarYContinuar(3);
    await pulsarTexto('Guardar metas');
    const conProteina = guardado.mock.calls.map((c) => c[0]).find((p) => 'preferenciaProteina' in p);
    expect(conProteina.preferenciaProteina).toBe('alta');
  });
});
