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

// Spec 312 (CA-8d): la cabecera dice «Paso N de M»; aquí se comprueba N con cualquier total.
const AHORA = new Date(2026, 10, 23, 10, 0, 0);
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

// Spec 249: «¿Desde cuándo entrenas?» ya no está en el alta; el enlace se prueba en «Terminar mis metas»
// (modo metas con metas pendientes), que empieza por ese paso. Con Mantenimiento y sin entreno: 4 pasos.
const PERFIL_PENDIENTE = { ...PERFIL_COMPLETO, nivelActividad: 'ligera', diasEntrenoSemana: 3, metasPendientes: true };
const montarTerminar = (props = {}) => montar({ modo: 'metas', perfilInicial: PERFIL_PENDIENTE, ...props });

const hastaExperiencia = async () => {
  expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
};

describe('CA-6: «Terminar mis metas» con «No entreno»', () => {
  // Spec 249: antes recorría el alta larga; ahora «Terminar mis metas» (Paso 1 = experiencia).
  test('aplica el atajo, no pregunta la proteína y el contador dice n − 1', async () => {
    const onCompletado = jest.fn();
    await montarTerminar({ onCompletado });
    await hastaExperiencia();
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();

    await pulsarEtiqueta(ENLACE);
    expect(screen.getByText('¿Cuánto te mueves fuera del gimnasio?')).toBeTruthy();
    // Spec 126 (RF-6): sin la proteína ni los días, «Terminar mis metas» tiene 4 pasos.
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();
    expect(anunciar).toHaveBeenLastCalledWith('Paso 2');
    expect(await cargarAreas()).toEqual(AREAS_SALUD);

    await rellenarYContinuar(1); // actividad (Spec 126: sin la pregunta de días)
    expect(screen.queryByText('¿Cuántos días entrenas a la semana?')).toBeNull();
    expect(screen.queryByText('¿Cuánta proteína quieres comer?')).toBeNull();
    expect(screen.getByText('¿Sabes tu porcentaje de grasa?')).toBeTruthy();
    expect(screen.getByText(/^Paso 3 de \d+$/)).toBeTruthy();
    await pulsarTexto('Continuar');
    expect(screen.getByText(/^Paso 4 de \d+$/)).toBeTruthy();
    await pulsarTexto('Guardar metas');
    expect(onCompletado).toHaveBeenCalledTimes(1);
    // La preferencia de proteína queda automática.
    const conProteina = guardado.mock.calls.map((c) => c[0]).find((p) => 'preferenciaProteina' in p);
    expect(conProteina.preferenciaProteina).toBe('auto');
    // Spec 126 (CA-4): sin la pregunta, se guardan 0 días (en el perfil, con las metas).
    expect(conProteina.diasEntrenoSemana).toBe(0);
  });

  // Spec 249: mismo caso en «Terminar mis metas» (Paso 1 = experiencia).
  test('Spec 126 (CA-4): al volver y elegir una fecha, el paso de días vuelve', async () => {
    await montarTerminar();
    await hastaExperiencia();
    await pulsarEtiqueta(ENLACE);
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1); // actividad
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    expect(screen.getByText(/^Paso 3 de \d+$/)).toBeTruthy();
    // Sin preselección con metas pendientes (Spec 189): ni el 0 de «No entreno» ni el valor por defecto.
    const radios = screen.getAllByRole('radio', { name: /^\d días?$/ });
    expect(radios).toHaveLength(8);
    radios.forEach((r) => expect(r).not.toBeChecked());
  });

  // Spec 249: mismo caso en «Terminar mis metas»; de los días a la experiencia hay dos «Atrás».
  test('Spec 126 (revisión): deshacer «No entreno» devuelve los días que se habían elegido', async () => {
    await montarTerminar();
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1); // actividad
    await pulsarEtiqueta('5 días');
    expect(screen.getByLabelText('5 días')).toBeChecked();
    // Atrás hasta la fecha de inicio, «No entreno» y vuelta a elegir una fecha.
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Atrás');
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    await pulsarEtiqueta(ENLACE);
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1); // actividad
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    expect(screen.getByLabelText('5 días')).toBeChecked();
    // Sigue contando como elegido: al terminar, los 5 días pasan a ser la meta semanal (Spec 105).
    const metaSemanal = jest.spyOn(preferenciaMetaSemanal, 'guardarMetaSemanal').mockResolvedValue(5);
    await pulsarTexto('Continuar');
    expect(screen.queryByText('¿Cuántos días entrenas a la semana?')).toBeNull();
    await rellenarYContinuar(2); // proteína y grasa
    await pulsarTexto('Guardar metas');
    expect(metaSemanal).toHaveBeenCalledWith(5);
    const conDias = guardado.mock.calls.map((c) => c[0]).filter((p) => 'diasEntrenoSemana' in p);
    expect(conDias[conDias.length - 1].diasEntrenoSemana).toBe(5);
  });

  // Spec 249: mismo caso en «Terminar mis metas» (la experiencia es el Paso 1).
  test('volver atrás y elegir una fecha deshace el atajo: vuelven las seis áreas y la proteína', async () => {
    await montarTerminar();
    await hastaExperiencia();
    await pulsarEtiqueta(ENLACE);
    expect(await cargarAreas()).toEqual(AREAS_SALUD);
    await pulsarEtiqueta('Atrás');
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    expect(await cargarAreas()).toEqual(TODAS_LAS_AREAS);
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
  });

  // Spec 249: mismo caso en «Terminar mis metas».
  test('deshacer el atajo devuelve las áreas que había antes, no siempre las seis (revisión)', async () => {
    await guardarAreas(['comida', 'estudio']);
    await montarTerminar();
    await hastaExperiencia();
    await pulsarEtiqueta(ENLACE);
    expect(await cargarAreas()).toEqual(AREAS_SALUD);
    await pulsarEtiqueta('Atrás');
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    expect(await cargarAreas()).toEqual(['comida', 'estudio']);
  });
});

describe('CA-6: alta con «No entreno»', () => {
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
    // Spec 249: el alta corta tiene 5 pasos; la experiencia y las metas van en «Terminar mis metas».
    expect(pasosDelFlujo({ objetivo: 'Mantenimiento', sinEntreno: true })).toHaveLength(5);
    // Spec 126 (RF-6): sin entreno tampoco se pregunta cuántos días (un paso menos).
    const terminar = pasosDelFlujo({ modo: 'metas', conExperiencia: true, objetivo: 'Mantenimiento', sinEntreno: true });
    expect(terminar).not.toContain(PASO_PROTEINA);
    expect(terminar).toHaveLength(4);
    expect(pasosDelFlujo({ modo: 'metas', objetivo: 'Mantenimiento', sinEntreno: true })).toHaveLength(3);
    expect(pasosDelFlujo({ modoEdicion: true, sinEntreno: true })).toHaveLength(6);
    // Spec 152 (CA-2): la bienvenida ya no cuenta preguntas; el texto es el mismo con o sin entreno.
    // Spec 249: nuevo texto del alta corta.
    expect(textoDuracionAlta({ sinEntreno: true })).toBe('Menos de 1 minuto para empezar.');
    expect(textoDuracionAlta()).toBe('Menos de 1 minuto para empezar.');
  });

  test('«Recalcular» con Entreno desmarcado no pregunta la proteína', async () => {
    await montar({ modo: 'metas', perfilInicial: PERFIL_COMPLETO, areasActivas: SIN_ENTRENO });
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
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
