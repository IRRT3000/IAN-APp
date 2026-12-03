/**
 * Spec 249: alta corta de 5 pasos; la experiencia y las metas van en «Terminar mis metas».
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { PASO_EXPERIENCIA, pasosDelFlujo, textoDuracionAlta } from '../src/components/onboarding/base';
import { avanzarTiempo, pulsarTexto, rellenarPasoActual, rellenarYContinuar } from '../test-utils/altaOnboarding';

const AHORA = new Date(2026, 11, 2, 10, 0, 0);
const HOY = '2026-12-02';

describe('pasosDelFlujo', () => {
  test('CA-1: el alta nueva tiene 5 pasos (Nombre, Sexo, Nacimiento, Medidas y Objetivo)', () => {
    expect(pasosDelFlujo({})).toEqual([1, 2, 3, 4, 6]);
  });

  test('CA-3: «Terminar mis metas» empieza por la experiencia', () => {
    const flujo = pasosDelFlujo({ modo: 'metas', conExperiencia: true });
    expect(flujo[0]).toBe(5);
    expect(flujo[0]).toBe(PASO_EXPERIENCIA);
  });

  test('CA-4: la edición sigue con 6 pasos y «Recalcular» no pregunta la experiencia', () => {
    expect(pasosDelFlujo({ modoEdicion: true })).toHaveLength(6);
    expect(pasosDelFlujo({ modo: 'metas' })).not.toContain(5);
  });
});

test('CA-6: la bienvenida dice «Menos de 1 minuto para empezar.»', () => {
  expect(textoDuracionAlta()).toBe('Menos de 1 minuto para empezar.');
});

describe('CA-1 y CA-2: montaje del alta corta', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('tras los 5 pasos sale la celebración y se guardan metasPendientes y fechaInicioEntreno = hoy', async () => {
    await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar'); // Nombre (opcional)
    await rellenarYContinuar(3); // Sexo, Nacimiento y Medidas
    expect(screen.getByText('¿Cuál es tu objetivo?')).toBeTruthy();
    await rellenarPasoActual();
    await pulsarTexto('Guardar perfil');
    expect(screen.getByRole('header', { name: 'Perfil listo' })).toBeTruthy();
    const perfil = await storage.cargarPerfilUsuario();
    expect(perfil.onboardingCompletado).toBe(true);
    expect(perfil.metasPendientes).toBe(true);
    expect(perfil.fechaInicioEntreno).toBe(HOY);
  });
});

describe('Spec 249 CA-3: la experiencia se guarda al seguir en «Terminar mis metas»', () => {
  test('pulsar Continuar en la experiencia guarda fechaInicioEntreno', async () => {
    const espia = jest.spyOn(storage, 'guardarPerfilCompletoUsuario');
    const perfil = { nombre: 'Gaby', sexo: 'Mujer', fechaNacimiento: '2004-05-01', alturaCm: 160, pesoKgBase: 60, objetivo: 'Mantenimiento', fechaInicioEntreno: '2025-01-10', onboardingCompletado: true, metasPendientes: true, metasRespondidas: ['fechaInicioEntreno'] }; // Spec 267 (CA-9): ya respondida, sale elegida
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfil} onCerrar={jest.fn()} onCompletado={jest.fn()} />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: /^Continuar/ }));
    await act(async () => {});
    expect(espia).toHaveBeenCalledWith(expect.objectContaining({ fechaInicioEntreno: '2025-01-10' }));
    espia.mockRestore();
  });
});
