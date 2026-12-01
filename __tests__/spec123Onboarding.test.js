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
import { DATOS_ALTA, avanzarTiempo, pulsarEtiqueta, pulsarTexto, rellenarYContinuar } from '../test-utils/altaOnboarding';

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
    // Spec 126 (RF-6): sin la proteína ni los días, el alta tiene 9 pasos.
    expect(screen.getByText('PASO 6 / 9')).toBeTruthy();
    expect(anunciar).toHaveBeenLastCalledWith('Paso 6 de 9');
    expect(await cargarAreas()).toEqual(AREAS_SALUD);

    await rellenarYContinuar(1, { objetivo: 'Mantenimiento' });
    expect(guardado).toHaveBeenCalledTimes(1);
    expect(guardado.mock.calls[0][0].fechaInicioEntreno).toBe(HOY_ISO);

    await rellenarYContinuar(1); // actividad (Spec 126: sin la pregunta de días)
    expect(screen.queryByText('¿Cuántos días entrenas a la semana?')).toBeNull();
    expect(screen.queryByText('¿Cuánta proteína quieres comer?')).toBeNull();
    expect(screen.getByText('¿Sabes tu porcentaje de grasa?')).toBeTruthy();
    expect(screen.getByText('PASO 8 / 9')).toBeTruthy();
    await pulsarTexto('Continuar');
    expect(screen.getByText('PASO 9 / 9')).toBeTruthy();
    await pulsarTexto('Guardar perfil');
    expect(screen.getByRole('header', { name: 'PERFIL LISTO' })).toBeTruthy();
    expect(screen.queryByText(/^Desde /)).toBeNull();
    // La preferencia de proteína queda automática.
    const conProteina = guardado.mock.calls.map((c) => c[0]).find((p) => 'preferenciaProteina' in p);
    expect(conProteina.preferenciaProteina).toBe('auto');
    // Spec 126 (CA-4): sin la pregunta, se guardan 0 días (en el perfil y en las metas).
    expect(guardado.mock.calls[0][0].diasEntrenoSemana).toBe(0);
    expect(conProteina.diasEntrenoSemana).toBe(0);
  });

  test('Spec 126 (CA-4): al volver y elegir una fecha, el paso de días vuelve', async () => {
    await montar();
    await hastaExperiencia();
    await pulsarEtiqueta(ENLACE);
    expect(screen.getByText('PASO 6 / 9')).toBeTruthy();
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    expect(screen.getByText('PASO 5 / 11')).toBeTruthy();
    await pulsarTexto('Continuar');
    await rellenarYContinuar(2, { ...DATOS_ALTA, objetivo: 'Mantenimiento' }); // objetivo y actividad
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    expect(screen.getByText('PASO 8 / 11')).toBeTruthy();
    // Sin preselección en la primera alta (Spec 105 RF-e2): ni el 0 de «No entreno» ni el valor por defecto.
    const radios = screen.getAllByRole('radio', { name: /^\d días?$/ });
    expect(radios).toHaveLength(8);
    radios.forEach((r) => expect(r).not.toBeChecked());
  });

  test('Spec 126 (revisión): deshacer «No entreno» devuelve los días que se habían elegido', async () => {
    await montar();
    await pulsarTexto('Empezar');
    await rellenarYContinuar(4);
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(2, { ...DATOS_ALTA, objetivo: 'Mantenimiento' });
    await pulsarEtiqueta('5 días');
    expect(screen.getByLabelText('5 días')).toBeChecked();
    // Atrás hasta la fecha de inicio, «No entreno» y vuelta a elegir una fecha.
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Atrás');
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    await pulsarEtiqueta(ENLACE);
    expect(screen.getByText('PASO 6 / 9')).toBeTruthy();
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(2, { ...DATOS_ALTA, objetivo: 'Mantenimiento' });
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    expect(screen.getByLabelText('5 días')).toBeChecked();
    // Sigue contando como elegido: al terminar, los 5 días pasan a ser la meta semanal (Spec 105).
    const metaSemanal = jest.spyOn(preferenciaMetaSemanal, 'guardarMetaSemanal').mockResolvedValue(5);
    await pulsarTexto('Continuar');
    expect(screen.queryByText('¿Cuántos días entrenas a la semana?')).toBeNull();
    await rellenarYContinuar(2); // proteína y grasa
    await pulsarTexto('Guardar perfil');
    expect(metaSemanal).toHaveBeenCalledWith(5);
    const conDias = guardado.mock.calls.map((c) => c[0]).filter((p) => 'diasEntrenoSemana' in p);
    expect(conDias[conDias.length - 1].diasEntrenoSemana).toBe(5);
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
    // Spec 126 (RF-6): sin entreno tampoco se pregunta cuántos días (un paso menos).
    expect(pasosDelFlujo({ objetivo: 'Mantenimiento', sinEntreno: true })).toHaveLength(9);
    expect(pasosDelFlujo({ modo: 'metas', objetivo: 'Mantenimiento', sinEntreno: true })).toHaveLength(3);
    expect(pasosDelFlujo({ modoEdicion: true, sinEntreno: true })).toHaveLength(6);
    // Spec 152 (CA-2): la bienvenida ya no cuenta preguntas; el texto es el mismo con o sin entreno.
    expect(textoDuracionAlta({ sinEntreno: true })).toBe('Unos 2 minutos para ajustar tus metas.');
    expect(textoDuracionAlta()).toBe('Unos 2 minutos para ajustar tus metas.');
  });

  test('«Recalcular» con Entreno desmarcado no pregunta la proteína', async () => {
    await montar({ modo: 'metas', perfilInicial: PERFIL_COMPLETO, areasActivas: SIN_ENTRENO });
    expect(screen.getByText('PASO 1 / 3')).toBeTruthy();
    await rellenarYContinuar(1);
    expect(screen.getByText('¿Sabes tu porcentaje de grasa?')).toBeTruthy();
  });

  test('«Recalcular» con Entreno desmarcado conserva la proteína elegida antes', async () => {
    await montar({
      modo: 'metas',
      perfilInicial: { ...PERFIL_COMPLETO, preferenciaProteina: 'alta', nivelActividad: 'ligera', diasEntrenoSemana: 3 },
      areasActivas: SIN_ENTRENO,
    });
    await rellenarYContinuar(2);
    await pulsarTexto('Guardar metas');
    const conProteina = guardado.mock.calls.map((c) => c[0]).find((p) => 'preferenciaProteina' in p);
    expect(conProteina.preferenciaProteina).toBe('alta');
    // Spec 126 (RF-6): con Entreno desmarcado se salta el paso, pero los días guardados se conservan.
    expect(conProteina.diasEntrenoSemana).toBe(3);
  });
});
